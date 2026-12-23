/**
 * @fileoverview KSF Common - Playwright E2E Test Helpers
 *
 * Shared base helpers for Playwright end-to-end tests across KSF projects.
 * Provides login, navigation, and page verification utilities that work
 * against a running WooCommerce/FrontAccounting instance.
 *
 * Environment variables:
 *   FA_BASE_URL   - Base URL of the target instance (default: http://localhost:8080)
 *   FA_USER       - Login username (default: opencode)
 *   FA_PASS       - Login password (default: opencode)
 *   FA_COMPANY_ID - Company index (default: 0)
 */

const BASE_URL = process.env.FA_BASE_URL || 'http://localhost:8080';
const FA_USER = process.env.FA_USER || 'opencode';
const FA_PASS = process.env.FA_PASS || 'opencode';
const COMPANY_ID = process.env.FA_COMPANY_ID || '0';

/**
 * Log into the target system as an administrator.
 * Handles common login form patterns:
 *   - WooCommerce /wp-login.php
 *   - FrontAccounting /index.php?login=1
 *
 * @param {import('@playwright/test').Page} page - Playwright page object
 * @param {Object} options
 * @param {string} [options.path='/wp-login.php'] - Login page path
 * @param {string} [options.userField='user_login'] - Username field name
 * @param {string} [options.passField='user_pass'] - Password field name
 * @param {string} [options.submitSelector='input[type="submit"]'] - Submit selector
 * @param {string} [options.logoutSelector='a:has-text("Logout")'] - Logout link selector
 * @returns {Promise<void>}
 */
async function ksfLogin(page, options = {}) {
  const {
    path = '/wp-login.php',
    userField = 'user_login',
    passField = 'user_pass',
    submitSelector = 'input[type="submit"]',
    logoutSelector = 'a:has-text("Logout")',
  } = options;

  await page.goto(BASE_URL + path, { waitUntil: 'networkidle', timeout: 30000 });

  await page.waitForSelector(`input[name="${userField}"]`, { timeout: 10000 });

  await page.fill(`input[name="${userField}"]`, FA_USER);
  await page.fill(`input[name="${passField}"]`, FA_PASS);

  await Promise.all([
    page.waitForNavigation({ timeout: 15000 }),
    page.click(submitSelector),
  ]);

  await page.waitForSelector(logoutSelector, { timeout: 15000 });
}

/**
 * Log out of the target system.
 *
 * @param {import('@playwright/test').Page} page - Playwright page object
 * @param {Object} options
 * @param {string} [options.logoutSelector='a:has-text("Logout")'] - Logout link selector
 * @returns {Promise<void>}
 */
async function ksfLogout(page, options = {}) {
  const { logoutSelector = 'a:has-text("Logout")' } = options;

  const logoutLink = page.locator(logoutSelector);
  if (await logoutLink.count() > 0) {
    await logoutLink.click();
    await page.waitForLoadState('networkidle');
  }
}

/**
 * Navigate to a URL path relative to BASE_URL.
 *
 * @param {import('@playwright/test').Page} page - Playwright page object
 * @param {string} path - Path to navigate to
 * @param {Object} options
 * @returns {Promise<import('@playwright/test').APIResponse>}
 */
async function ksfGoto(page, path, options = {}) {
  return page.goto(BASE_URL + path, { waitUntil: 'networkidle', timeout: 30000, ...options });
}

/**
 * Verify a page renders successfully with expected content.
 * Returns the page body text so the caller can assert on it.
 *
 * @param {import('@playwright/test').Page} page - Playwright page object
 * @param {string} expectedText - Text expected to appear in the page body
 * @param {Object} options
 * @param {number} [options.status=200] - Expected HTTP status code
 * @returns {Promise<string>} Page body text
 */
async function ksfVerifyPage(page, expectedText, options = {}) {
  const { status = 200 } = options;

  const response = await page.waitForNavigation({ waitUntil: 'networkidle', timeout: 30000 });
  if (response && response.status() !== status) {
    throw new Error(`Expected status ${status}, got ${response.status()}`);
  }

  const body = await page.textContent('body');
  if (!body.includes(expectedText)) {
    throw new Error(`Expected page to contain "${expectedText}", but it did not`);
  }

  return body;
}

/**
 * Wait for an element and click it.
 *
 * @param {import('@playwright/test').Page} page - Playwright page object
 * @param {string} selector - CSS selector
 * @param {Object} options
 * @returns {Promise<void>}
 */
async function ksfClick(page, selector, options = {}) {
  await page.waitForSelector(selector, { timeout: 10000 });
  await page.click(selector, options);
}

/**
 * Fill a form field by name.
 *
 * @param {import('@playwright/test').Page} page - Playwright page object
 * @param {string} name - Field name attribute
 * @param {string} value - Value to fill
 * @returns {Promise<void>}
 */
async function ksfFill(page, name, value) {
  await page.waitForSelector(`input[name="${name}"], textarea[name="${name}"], select[name="${name}"]`, { timeout: 10000 });
  await page.fill(`input[name="${name}"], textarea[name="${name}"], select[name="${name}"]`, value);
}

module.exports = {
  ksfLogin,
  ksfLogout,
  ksfGoto,
  ksfVerifyPage,
  ksfClick,
  ksfFill,
  BASE_URL,
  FA_USER,
  FA_PASS,
  COMPANY_ID,
};
