import { expect, type Locator, type Page } from '@playwright/test';
import { test } from '../bundle-test';

const testUrl = '/test/popover/index.html';

type Edges = { top: number; bottom: number; left: number; width: number };

const edges = (locator: Locator): Promise<Edges> =>
  locator.evaluate((element) => {
    const { top, bottom, left, width } = element.getBoundingClientRect();

    return { top, bottom, left, width };
  });

const parts = (page: Page, testId: string): { control: Locator; dropdown: Locator; choices: Locator } => {
  const group = page.getByTestId(testId);
  const dropdown = group.locator('.choices__list--dropdown');

  return { control: group.locator('.choices'), dropdown, choices: dropdown.locator('[data-choice-selectable]') };
};

const isInTopLayer = (dropdown: Locator): Promise<boolean> =>
  dropdown.evaluate((element) => element.matches(':popover-open'));

const borderOverlap = 1;

const expectAttached = async (control: Locator, dropdown: Locator, side: 'above' | 'below'): Promise<void> => {
  await expect
    .poll(async () => {
      const controlEdges = await edges(control);
      const dropdownEdges = await edges(dropdown);
      const gap = side === 'below' ? dropdownEdges.top - controlEdges.bottom : controlEdges.top - dropdownEdges.bottom;

      return Math.max(
        Math.abs(gap + borderOverlap),
        Math.abs(dropdownEdges.left - controlEdges.left),
        Math.abs(dropdownEdges.width - controlEdges.width),
      );
    })
    .toBeLessThan(1);
};

test.describe('Choices - popover dropdown', () => {
  test.use({ viewport: { width: 1000, height: 1300 } });

  test.beforeEach(async ({ page, bundle }) => {
    if (bundle) {
      await page.route('**/assets/scripts/choices.js', (route) => route.continue({ url: bundle }));
    }
  });

  test('is not clipped or covered by other elements', async ({ page }) => {
    await page.goto(testUrl);
    const { control, dropdown, choices } = parts(page, 'clipped');
    await control.click();
    expect(await isInTopLayer(dropdown)).toBe(true);
    await expectAttached(control, dropdown, 'below');
    await expect(dropdown).toHaveCSS('color', 'rgb(10, 20, 30)');

    await choices.nth(3).click();
    await expect(control.locator('.choices__list--single')).toContainText('Choice 4');
    await expect(dropdown).toBeHidden();
    expect(await isInTopLayer(dropdown)).toBe(false);
  });

  test('works inside a modal dialog', async ({ page }) => {
    await page.goto(testUrl);
    await page.getByTestId('dialog').evaluate((dialog: HTMLDialogElement) => dialog.showModal());
    const { control, dropdown, choices } = parts(page, 'dialog');
    await control.click();
    await expectAttached(control, dropdown, 'below');
    await choices.nth(3).click();
    await expect(control.locator('.choices__list--single')).toContainText('Choice 4');
  });

  test('follows the control when a container or the page scrolls', async ({ page }) => {
    await page.goto(testUrl);
    const { control, dropdown } = parts(page, 'scroller');
    await control.click();
    const before = await edges(control);
    await page.getByTestId('scroller').evaluate((element) => element.scrollBy(0, 25));
    expect((await edges(control)).top).toBeCloseTo(before.top - 25, 0);
    await expectAttached(control, dropdown, 'below');
    await page.evaluate(() => window.scrollBy(0, 30));
    expect((await edges(control)).top).toBeCloseTo(before.top - 55, 0);
    await expectAttached(control, dropdown, 'below');
  });

  test('closes if the control is scrolled out of sight', async ({ page }) => {
    await page.goto(testUrl);
    const { control, dropdown } = parts(page, 'scroller');
    await control.click();
    await expectAttached(control, dropdown, 'below');
    await page.getByTestId('scroller').evaluate((element) => element.scrollTo(0, 300));
    await expect(dropdown).toBeHidden();
    await expect(control).not.toHaveClass(/is-open/);
  });

  test('stays open if it is opened while the control is out of sight', async ({ page }) => {
    await page.goto(testUrl);
    const { control, dropdown } = parts(page, 'bottom');
    await page.evaluate(() => (window as any).instances.bottom.showDropdown(true));
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(dropdown).toBeVisible();
    await expect(control).toBeInViewport();
    await expectAttached(control, dropdown, 'above');
  });

  test('follows the control when a container in a shadow root scrolls', async ({ page }) => {
    await page.goto(testUrl);
    const { control, dropdown } = parts(page, 'shadow');
    await control.click();
    expect(await isInTopLayer(dropdown)).toBe(true);
    const before = await edges(control);
    await page.locator('#scroll').evaluate((element) => element.scrollBy(0, 15));
    expect((await edges(control)).top).toBeCloseTo(before.top - 15, 0);
    await expectAttached(control, dropdown, 'below');
  });

  test('follows the control when it grows', async ({ page }) => {
    await page.goto(testUrl);
    const { control, dropdown, choices } = parts(page, 'multiple');
    await control.click();
    const { bottom } = await edges(control);
    for (let i = 0; i < 4; i += 1) {
      await choices.first().click();
    }
    expect((await edges(control)).bottom).toBeGreaterThan(bottom + 10);
    await expectAttached(control, dropdown, 'below');
  });

  test('follows the control when the layout changes', async ({ page }) => {
    await page.goto(testUrl);
    const { control, dropdown } = parts(page, 'multiple');
    await control.click();
    const { top } = await edges(control);
    await page.evaluate(() => {
      document.body.style.paddingTop = '100px';
    });
    expect((await edges(control)).top).toBeCloseTo(top + 80, 0);
    await expectAttached(control, dropdown, 'below');
  });

  test('flips above the control, and stays attached when filtered', async ({ page }) => {
    await page.goto(testUrl);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const { control, dropdown, choices } = parts(page, 'bottom');
    await control.click();
    await expect(control).toHaveClass(/is-flipped/);
    await expectAttached(control, dropdown, 'above');
    const { top } = await edges(dropdown);
    await dropdown.locator('input').fill('Choice 12');
    await expect(choices.first()).toContainText('Choice 12');
    await expect.poll(async () => (await edges(dropdown)).top).toBeGreaterThan(top);
    await expectAttached(control, dropdown, 'above');
  });

  test('shrinks to fit if there is not enough space on either side', async ({ page }) => {
    await page.setViewportSize({ width: 500, height: 260 });
    await page.goto(testUrl);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const { control, dropdown, choices } = parts(page, 'bottom');
    await control.click();
    await expectAttached(control, dropdown, 'above');
    expect((await edges(dropdown)).top).toBeGreaterThanOrEqual(0);
    await choices.last().click();
    await expect(control.locator('.choices__list--single')).toContainText('Choice 12');
  });

  test('opens above the input if the control is taller than the viewport', async ({ page }) => {
    await page.goto(testUrl);
    await page.getByTestId('oversized').evaluate((element) => element.removeAttribute('hidden'));
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const { control, dropdown, choices } = parts(page, 'oversized');
    const input = control.locator('input');
    await input.click();
    await expect.poll(async () => Math.abs((await edges(dropdown)).bottom - (await edges(input)).top)).toBeLessThan(3);
    expect((await edges(dropdown)).top).toBeGreaterThanOrEqual(0);
    await choices.nth(3).click();
    await expect(control.locator('.choices__list--multiple .choices__item')).toContainText('Choice 4');

    await page.evaluate(() => window.scrollBy(0, -400));
    await expect.poll(async () => (await edges(dropdown)).bottom).toBeLessThanOrEqual(1300);
    await choices.first().click();
    await expect(control.locator('.choices__list--multiple .choices__item')).toHaveCount(2);
  });

  test('opens within the viewport if the control is taller than it and has no input', async ({ page }) => {
    await page.goto(testUrl);
    await page.getByTestId('oversized-no-search').evaluate((element) => element.removeAttribute('hidden'));
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const { control, choices } = parts(page, 'oversized-no-search');
    await control.click();
    await choices.last().click();
    await expect(control.locator('.choices__list--multiple .choices__item')).toContainText('Choice 12');
  });

  test('stays below a tall control if it fits there', async ({ page }) => {
    await page.goto(testUrl);
    await page.getByTestId('oversized').evaluate((element) => {
      element.removeAttribute('hidden');
      element.querySelector<HTMLElement>('.choices__inner')!.style.paddingTop = '760px';
      document.body.style.paddingBottom = '2000px';
      window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY);
    });
    const { control, dropdown } = parts(page, 'oversized');
    await control.locator('input').click();
    await expectAttached(control, dropdown, 'below');
  });

  test('moves above the control if added choices do not fit below', async ({ page }) => {
    await page.goto(testUrl);
    await page.evaluate(() => {
      document.body.style.paddingBottom = '100px';
      window.scrollTo(0, document.body.scrollHeight);
      (window as any).instances.bottom.clearChoices();
    });
    const { control, dropdown, choices } = parts(page, 'bottom');
    await control.click();
    await expectAttached(control, dropdown, 'below');
    await page.evaluate(() =>
      (window as any).instances.bottom.setChoices(
        Array.from({ length: 20 }, (_, index) => ({ value: `${index}`, label: `Added ${index}` })),
      ),
    );
    await expectAttached(control, dropdown, 'above');
    await expect(control).toHaveClass(/is-flipped/);
    await choices.last().click();
    await expect(control.locator('.choices__list--single')).toContainText('Added 19');
    await expect(control).not.toHaveClass(/is-flipped/);
  });

  test('moves above the control if it can not be reached with the position bottom', async ({ page }) => {
    await page.goto(testUrl);
    await page.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight);
      (window as any).instances.bottom.containerOuter.position = 'bottom';
    });
    const { control, dropdown, choices } = parts(page, 'bottom');
    await control.click();
    await expectAttached(control, dropdown, 'above');
    await choices.last().click();
    await expect(control.locator('.choices__list--single')).toContainText('Choice 12');
  });

  test('stays attached if the browser measures and positions from different origins', async ({ page }) => {
    await page.goto(testUrl);
    await page.evaluate(() => {
      const offset = 200;
      const measure = Element.prototype.getBoundingClientRect;
      Element.prototype.getBoundingClientRect = function getBoundingClientRect(): DOMRect {
        const { left, top, width, height } = measure.call(this);

        return new DOMRect(left, top - offset, width, height);
      };
      Object.defineProperty(window.visualViewport, 'offsetTop', { value: offset });
      Object.defineProperty(window.visualViewport, 'height', { value: window.innerHeight - offset });
      document.body.style.paddingTop = `${offset}px`;
    });
    const { control, dropdown, choices } = parts(page, 'multiple');
    await control.click();
    await expectAttached(control, dropdown, 'below');
    await choices.first().click();
    await expectAttached(control, dropdown, 'below');
  });

  for (const dir of ['ltr', 'rtl']) {
    test(`starts at the same side as the control if it is wider, and stays within the page (${dir})`, async ({
      page,
    }) => {
      await page.goto(testUrl);
      await page.addStyleTag({ content: '.choices { --choices-dropdown-width: 500px; }' });
      await page.evaluate((value) => {
        document.documentElement.dir = value;
      }, dir);
      const { control, dropdown, choices } = parts(page, 'multiple');
      const start = dir === 'rtl' ? 'right' : 'left';
      const side = (locator: Locator, name: 'left' | 'right'): Promise<number> =>
        locator.evaluate((element, key) => element.getBoundingClientRect()[key], name);
      await control.click();
      expect(await side(dropdown, start)).toBeCloseTo(await side(control, start), 0);

      // on the other side of the page there is no space for it
      await page.getByTestId('multiple').evaluate((element) => {
        element.style.marginInlineStart = `${document.body.clientWidth - 340}px`;
      });
      const edge = dir === 'rtl' ? 0 : await page.evaluate(() => document.documentElement.clientWidth);
      const end = dir === 'rtl' ? 'left' : 'right';
      await expect.poll(async () => Math.abs((await side(dropdown, end)) - edge)).toBeLessThan(1);
      await choices.nth(3).click();
      await expect(control.locator('.choices__list--multiple .choices__item')).toContainText('Choice 4');
    });
  }

  test('is not wider than the page', async ({ page }) => {
    await page.goto(testUrl);
    await page.addStyleTag({ content: '.choices { --choices-dropdown-width: 5000px; }' });
    const { control, dropdown } = parts(page, 'multiple');
    await control.click();
    const { left, width } = await edges(dropdown);
    expect(left).toBeCloseTo(0, 0);
    expect(width).toBeCloseTo(await page.evaluate(() => document.documentElement.clientWidth), 0);
  });

  test('can have a maximum width of its own', async ({ page }) => {
    await page.goto(testUrl);
    await page.addStyleTag({
      content: '.choices { --choices-dropdown-width: 5000px; } .choices__list--dropdown { max-width: 400px; }',
    });
    const { control, dropdown } = parts(page, 'multiple');
    await control.click();
    await expect(dropdown).toHaveCSS('width', '400px');
    expect((await edges(dropdown)).left).toBeCloseTo((await edges(control)).left, 0);
  });

  test('can have a gap to the control', async ({ page }) => {
    await page.goto(testUrl);
    await page.addStyleTag({ content: '.choices { font-size: 16px; --choices-dropdown-gap: 0.5em; }' });
    const gap = async ({ control, dropdown }: ReturnType<typeof parts>, side: 'above' | 'below'): Promise<number> => {
      const controlEdges = await edges(control);
      const dropdownEdges = await edges(dropdown);

      return side === 'below' ? dropdownEdges.top - controlEdges.bottom : controlEdges.top - dropdownEdges.bottom;
    };
    const multiple = parts(page, 'multiple');
    await multiple.control.click();
    await expect.poll(() => gap(multiple, 'below')).toBeCloseTo(8, 0);
    await page.keyboard.press('Escape');

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const bottom = parts(page, 'bottom');
    await bottom.control.click();
    await expect.poll(() => gap(bottom, 'above')).toBeCloseTo(8, 0);
    await page.keyboard.press('Escape');

    // and keeps it if there is not enough space
    await page.setViewportSize({ width: 500, height: 260 });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await bottom.control.click();
    await expect.poll(() => gap(bottom, 'above')).toBeCloseTo(8, 0);
    expect((await edges(bottom.dropdown)).top).toBeGreaterThan(-1);
  });

  test('can have a gap to the control without the popover', async ({ page }) => {
    await page.goto(testUrl);
    await page.addStyleTag({ content: '.choices { --choices-dropdown-gap: 8px; }' });
    const { control, dropdown } = parts(page, 'disabled');
    await control.click();
    expect((await edges(dropdown)).top - (await edges(control)).bottom).toBeCloseTo(8, 0);
  });

  test('can have a custom width', async ({ page }) => {
    await page.goto(testUrl);
    await page.addStyleTag({ content: '.choices { --choices-dropdown-width: 500px; }' });
    const { control, dropdown } = parts(page, 'multiple');
    await control.click();
    await expect(dropdown).toHaveCSS('width', '500px');
    expect((await edges(dropdown)).left).toBeCloseTo((await edges(control)).left, 0);
  });

  test('is cleaned up when destroyed while open', async ({ page }) => {
    await page.goto(testUrl);
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));
    const { control, dropdown } = parts(page, 'clipped');
    await control.click();
    await expect(dropdown).toBeVisible();
    await page.evaluate(() => (window as any).instances.clipped.destroy());
    await expect(dropdown).toHaveCount(0);
    await page.evaluate(() => window.scrollBy(0, 30));
    await page.evaluate(() => (window as any).instances.clipped.init());
    await control.click();
    await expectAttached(control, dropdown, 'below');
    expect(errors).toEqual([]);
  });

  test('is positioned within the container if disabled', async ({ page }) => {
    await page.goto(testUrl);
    const { control, dropdown } = parts(page, 'disabled');
    await control.click();
    await expect(dropdown).not.toHaveAttribute('popover');
    await expect(dropdown).toHaveCSS('position', 'absolute');
    await expectAttached(control, dropdown, 'below');
  });

  test('is positioned within the container if the browser has no support', async ({ page }) => {
    await page.addInitScript(() => {
      delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
    });
    await page.goto(testUrl);
    const { control, dropdown, choices } = parts(page, 'multiple');
    await control.click();
    await expect(dropdown).not.toHaveAttribute('popover');
    await expect(dropdown).toHaveCSS('position', 'absolute');
    await expectAttached(control, dropdown, 'below');
    await choices.first().click();
    await expect(control.locator('.choices__list--multiple .choices__item')).toHaveCount(1);
  });
});
