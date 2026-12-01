/**
 * AI-Powered Search Term Intent & Negative Keyword Analyzer
 * Pulls recent search terms from Google Ads, classifies user intent via OpenAI API,
 * and logs actionable negative keyword recommendations into a Google Sheet.
 */

const CONFIG = {
  OPENAI_API_KEY: 'YOUR_OPENAI_API_KEY',
  SPREADSHEET_URL: 'https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/edit',
  SHEET_NAME: 'AI_Search_Term_Audit',
  BUSINESS_CONTEXT: 'B2B SaaS platform offering enterprise cloud accounting software',
  MIN_CLICKS: 2,
  DATE_RANGE: 'LAST_30_DAYS'
};

function main() {
  const sheet = getOrCreateSheet(CONFIG.SPREADSHEET_URL, CONFIG.SHEET_NAME);
  const query = `
    SELECT
      search_term_view.search_term,
      campaign.name,
      metrics.clicks,
      metrics.cost_micros,
      metrics.conversions
    FROM search_term_view
    WHERE segments.date DURING ${CONFIG.DATE_RANGE}
      AND metrics.clicks >= ${CONFIG.MIN_CLICKS}
    ORDER BY metrics.cost_micros DESC
    LIMIT 50
  `;

  const rows = AdsApp.search(query);
  const outputRows = [];

  while (rows.hasNext()) {
    const row = rows.next();
    const term = row.searchTermView.searchTerm;
    const campaign = row.campaign.name;
    const clicks = row.metrics.clicks;
    const cost = (row.metrics.costMicros / 1000000).toFixed(2);
    const conversions = row.metrics.conversions;

    const classification = classifySearchTermWithAI(term);

    outputRows.push([
      new Date().toISOString().split('T')[0],
      campaign,
      term,
      clicks,
      cost,
      conversions,
      classification.intent,
      classification.action,
      classification.reason
    ]);
  }

  if (outputRows.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, outputRows.length, 9).setValues(outputRows);
    Logger.log(`Processed and logged ${outputRows.length} search terms.`);
  }
}

function classifySearchTermWithAI(searchTerm) {
  const prompt = `
    Business context: ${CONFIG.BUSINESS_CONTEXT}.
    Analyze this Google Ads search query: "${searchTerm}".
    Return ONLY valid JSON with keys:
    - "intent": "HIGH_INTENT" | "INFORMATIONAL" | "IRRELEVANT"
    - "action": "KEEP" | "ADD_NEGATIVE"
    - "reason": short 1-sentence explanation.
  `;

  const payload = {
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.2,
    response_format: { type: 'json_object' }
  };

  const options = {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: `Bearer ${CONFIG.OPENAI_API_KEY}` },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  try {
    const response = UrlFetchApp.fetch('https://api.openai.com/v1/chat/completions', options);
    const json = JSON.parse(response.getContentText());
    return JSON.parse(json.choices[0].message.content);
  } catch (e) {
    return { intent: 'ERROR', action: 'REVIEW_MANUALLY', reason: e.message };
  }
}

function getOrCreateSheet(url, sheetName) {
  const ss = SpreadsheetApp.openByUrl(url);
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.appendRow(['Date', 'Campaign', 'Search Term', 'Clicks', 'Cost', 'Conversions', 'AI Intent', 'Recommended Action', 'Reasoning']);
  }
  return sheet;
}
