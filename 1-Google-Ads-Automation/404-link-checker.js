/**
 * MCC 404 Link Checker Script
 * Scans Final URLs across all child accounts in a Google Ads Manager Account (MCC)
 * and sends an email alert when broken landing pages (HTTP >= 400) are detected.
 */

const CONFIG = {
  EMAIL: 'panagiotis.penteskoufis.ads@gmail.com', 
  SANDBOX_MODE: true,
  SANDBOX_URLS: [
    'https://example.com',
    'https://example.com/broken-landing-page-404'
  ]
};

function main() {
  const brokenUrls = [];
  const checkedUrls = {};
  const isPreview = AdsApp.getExecutionInfo().isPreview();

  Logger.log(`Starting MCC 404 Link Checker... (Preview mode: ${isPreview})`);

  
  const accountIterator = AdsManagerApp.accounts().get();
  while (accountIterator.hasNext()) {
    const account = accountIterator.next();
    AdsManagerApp.select(account);

    const adIterator = AdsApp.ads()
      .withCondition("ad_group_ad.status IN ('ENABLED', 'PAUSED')")
      .get();

    while (adIterator.hasNext()) {
      const ad = adIterator.next();
      const url = ad.urls().getFinalUrl();
      if (url && !checkedUrls[url]) {
        checkedUrls[url] = true;
        checkUrl(url, account.getName(), ad.getCampaign().getName(), brokenUrls);
      }
    }
  }

  
  if (CONFIG.SANDBOX_MODE) {
    Logger.log('--- Running Sandbox URL Checks ---');
    CONFIG.SANDBOX_URLS.forEach(url => {
      if (!checkedUrls[url]) {
        checkedUrls[url] = true;
        checkUrl(url, 'Sandbox Account', 'Demo Search Campaign', brokenUrls);
      }
    });
  }

  
  if (brokenUrls.length > 0) {
    Logger.log(`Total broken URLs found: ${brokenUrls.length}`);
    if (!isPreview) {
      const body = brokenUrls
        .map(item => `[${item.code}] ${item.account} | ${item.campaign} | ${item.url}`)
        .join('\n');
      MailApp.sendEmail(
        CONFIG.EMAIL,
        `Google Ads MCC Alert: ${brokenUrls.length} Broken URLs Detected`,
        body
      );
      Logger.log(`Alert email sent to ${CONFIG.EMAIL}`);
    } else {
      Logger.log('Preview mode active: Email alert skipped to prevent spam.');
    }
  } else {
    Logger.log('All checked URLs returned healthy HTTP status codes.');
  }
}

function checkUrl(url, accountName, campaignName, brokenUrls) {
  try {
    const response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    const statusCode = response.getResponseCode();

    if (statusCode >= 400) {
      brokenUrls.push({
        account: accountName,
        campaign: campaignName,
        url: url,
        code: statusCode
      });
      Logger.log(`[BROKEN - ${statusCode}] ${url} (${accountName} > ${campaignName})`);
    } else {
      Logger.log(`[OK - ${statusCode}] ${url}`);
    }
  } catch (e) {
    Logger.log(`[ERROR] Failed to fetch ${url}: ${e.message}`);
  }
}
