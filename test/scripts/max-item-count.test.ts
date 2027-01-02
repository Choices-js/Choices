import { afterEach, describe, expect, it } from 'vitest';
import Choices, { Options } from '../../src';

describe('maxItemCount backing options', () => {
  let instance: Choices | undefined;

  afterEach(() => {
    instance?.destroy();
    instance = undefined;
    document.body.innerHTML = '';
  });

  const setup = (config: Partial<Options>): HTMLFormElement => {
    document.body.innerHTML = `
      <form>
        <select name="tags" multiple></select>
      </form>`;
    const form = document.querySelector('form')!;
    instance = new Choices(form.querySelector('select')!, config);

    return form;
  };

  it('creates backing options when selected config choices reach maxItemCount', () => {
    const form = setup({
      maxItemCount: 2,
      choices: [
        { value: 'alpha', label: 'Alpha', selected: true },
        { value: 'beta', label: 'Beta', selected: true },
        { value: 'gamma', label: 'Gamma' },
      ],
    });

    expect(instance!.getValue(true)).to.deep.equal(['alpha', 'beta']);
    expect(new FormData(form).getAll('tags')).to.deep.equal(['alpha', 'beta']);

    const { children } = instance!.choiceList.element;
    expect(children).to.have.length(1);
    expect(children[0].classList.contains('choices__notice')).to.equal(true);
    expect(children[0].textContent).to.equal('Only 2 values can be added');
  });

  it('creates backing options when setValue reaches maxItemCount', () => {
    const form = setup({ maxItemCount: 2 });

    instance!.setValue(['alpha', 'beta']);

    expect(instance!.getValue(true)).to.deep.equal(['alpha', 'beta']);
    expect(new FormData(form).getAll('tags')).to.deep.equal(['alpha', 'beta']);
  });

  it('creates a backing option when a typed choice reaches maxItemCount', () => {
    const form = setup({ maxItemCount: 2, addChoices: true });
    const addTypedChoice = (value: string): void => {
      instance!.showDropdown();
      instance!.input.element.value = value;
      instance!.input.element.dispatchEvent(new InputEvent('input', { bubbles: true }));
      instance!.input.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    };

    addTypedChoice('x');
    addTypedChoice('y');

    expect(instance!.getValue(true)).to.deep.equal(['x', 'y']);
    expect(new FormData(form).getAll('tags')).to.deep.equal(['x', 'y']);
  });
});
