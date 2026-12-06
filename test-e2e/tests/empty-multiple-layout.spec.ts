import { expect } from '@playwright/test';
import { test } from '../bundle-test';

test.describe('Empty multiple-select layout (#1368)', () => {
  test.beforeEach(async ({ page, bundle }) => {
    if (bundle) {
      await page.route('**/assets/scripts/choices.js', (route) => route.continue({ url: bundle }));
    }
    await page.goto('/test/select-multiple/empty-layout.html');
  });

  for (const testId of ['empty-no-search', 'empty-no-search-rtl']) {
    test(`preserves an empty line for ${testId}`, async ({ page }) => {
      const group = page.getByTestId(testId);
      const inner = group.locator('.choices__inner');
      const list = group.locator('.choices__list--multiple');
      const emptyHeight = (await inner.boundingBox())!.height;
      const lineHeight = await list.evaluate((element) => parseFloat(getComputedStyle(element).lineHeight));
      expect(emptyHeight).toBeGreaterThanOrEqual(lineHeight);
      await expect(list.locator('.choices__item')).toHaveCount(0);
      await inner.click();
      await group.locator('.choices__list--dropdown [data-choice-selectable]').first().click();
      await expect(list.locator('.choices__item')).toHaveCount(1);
      const populatedHeight = (await inner.boundingBox())!.height;
      expect(emptyHeight).toBeGreaterThan(populatedHeight * 0.6);
      await list.locator('button').click();
      await expect(list.locator('.choices__item')).toHaveCount(0);
      expect((await inner.boundingBox())!.height).toBeCloseTo(emptyHeight, 0);
    });
  }

  test('does not insert a spacer or force a full-width search input in a narrow control', async ({ page }) => {
    const group = page.getByTestId('search');
    const list = group.locator('.choices__list--multiple');
    const input = group.locator('input[type="search"]');
    expect(await list.evaluate((element) => getComputedStyle(element, '::before').content)).toBe('none');
    await input.fill('Alpha');
    await group.locator('.choices__list--dropdown [data-choice-selectable]').first().click();
    await expect(list.locator('.choices__item')).toHaveCount(1);
    expect(await list.evaluate((element) => getComputedStyle(element, '::before').content)).toBe('none');
    expect(await input.evaluate((element) => (element as HTMLInputElement).style.width)).toBe('1ch');
  });
});
