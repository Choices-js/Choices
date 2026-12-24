import { expect, Page } from '@playwright/test';
import { test } from '../bundle-test';

const url = '/test/select-multiple/rtl-remove-button.html';

const measure = (page: Page, testId: string) =>
  page
    .getByTestId(testId)
    .locator('.choices__list--multiple .choices__item')
    .evaluate((item) => {
      const button = item.querySelector('.choices__button')!;
      const label = document.createRange();
      label.selectNode(item.firstChild!);
      const itemBox = item.getBoundingClientRect();
      const buttonBox = button.getBoundingClientRect();
      const labelBox = label.getBoundingClientRect();
      const { borderLeftWidth, borderRightWidth } = getComputedStyle(button);

      return {
        borderLeftWidth,
        borderRightWidth,
        buttonToLeftEdge: buttonBox.left - itemBox.left,
        buttonToRightEdge: itemBox.right - buttonBox.right,
        labelToLeftEdge: labelBox.left - itemBox.left,
        labelToRightEdge: itemBox.right - labelBox.right,
      };
    });

test.describe('Remove button in right-to-left layouts (#1067)', () => {
  test.beforeEach(async ({ page, bundle }) => {
    if (bundle) {
      await page.route('**/assets/scripts/choices.js', (route) => route.continue({ url: bundle }));
    }
    await page.goto(url);
  });

  for (const testId of ['document', 'element-rtl', 'wrapper-rtl', 'text-rtl']) {
    test(`mirrors the left-to-right layout for ${testId}`, async ({ page }) => {
      const ltr = await measure(page, 'document');
      if (testId === 'document') {
        await page.goto(`${url}?dir=rtl`);
      }
      const rtl = await measure(page, testId);

      expect(rtl.borderRightWidth).toBe('1px');
      expect(rtl.borderLeftWidth).toBe('0px');
      expect(rtl.buttonToLeftEdge).toBeCloseTo(ltr.buttonToRightEdge, 0);
      expect(rtl.buttonToRightEdge).toBeCloseTo(ltr.buttonToLeftEdge, 0);
      expect(rtl.labelToRightEdge).toBeCloseTo(ltr.labelToLeftEdge, 0);
      expect(rtl.labelToLeftEdge).toBeCloseTo(ltr.labelToRightEdge, 0);
    });
  }

  for (const testId of ['document', 'ltr-in-rtl']) {
    test(`keeps the left-to-right layout for ${testId}`, async ({ page }) => {
      const { borderLeftWidth, borderRightWidth, buttonToLeftEdge, buttonToRightEdge } = await measure(page, testId);

      expect(borderLeftWidth).toBe('1px');
      expect(borderRightWidth).toBe('0px');
      expect(buttonToRightEdge).toBeLessThan(buttonToLeftEdge);
    });
  }
});
