import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Choices from '../../src';
import { InputChoice } from '../../src/scripts/interfaces/input-choice';

describe('setChoices() with a promise', () => {
  let instance: Choices;
  let select: HTMLSelectElement;
  let resolve: (choices: InputChoice[]) => void;

  const load = (): Promise<Choices> =>
    instance.setChoices(
      () =>
        new Promise<InputChoice[]>((r) => {
          resolve = r;
        }),
    );
  const untilLoading = (): Promise<unknown> =>
    vi.waitFor(() => expect(instance.containerOuter.isLoading).to.equal(true));

  const create = (html: string): void => {
    document.body.innerHTML = html;
    select = document.querySelector('select')!;
    instance = new Choices(select);
  };

  beforeEach(() => {
    vi.spyOn(console, 'error');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    instance.destroy();
    document.body.innerHTML = '';
  });

  it.each([
    '<select disabled></select>',
    '<select multiple disabled></select>',
    '<fieldset disabled><select></select></fieldset>',
  ])('keeps %s disabled', async (html) => {
    create(html);
    const loaded = load();
    await untilLoading();
    resolve([{ value: '1', label: 'One' }]);
    await loaded;

    expect(instance._store.choices.length).to.equal(1);
    expect(instance.containerOuter.isLoading).to.equal(false);
    expect(instance.containerOuter.isDisabled).to.equal(true);
    expect(select.disabled).to.equal(true);

    instance.enable();
    expect(select.disabled).to.equal(false);
  });

  it('enables the select again after two overlapping requests', async () => {
    create('<select></select>');
    const first = load();
    const resolveFirst = resolve;
    const second = load();
    await untilLoading();
    resolveFirst([{ value: '1', label: 'One' }]);
    await first;
    resolve([{ value: '2', label: 'Two' }]);
    await second;

    expect(instance._store.choices.length).to.equal(2);
    expect(select.disabled).to.equal(false);
    expect(instance.containerOuter.isDisabled).to.equal(false);
  });

  it.each([true, false])('does nothing after destroy() (loading=%s)', async (whileLoading) => {
    create('<select><option value="1">One</option></select>');
    const loaded = load();
    if (whileLoading) {
      await untilLoading();
      expect(select.disabled).to.equal(true);
    }
    instance.destroy();
    expect(select.disabled).to.equal(false);

    const listen = vi.spyOn(document.documentElement, 'addEventListener');
    resolve([{ value: '2', label: 'Two' }]);
    await loaded;

    expect(select.disabled).to.equal(false);
    expect(select.options.length).to.equal(1);
    expect(listen).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});
