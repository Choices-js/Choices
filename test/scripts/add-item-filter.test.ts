import { afterEach, describe, expect, it } from 'vitest';
import Choices from '../../src';

describe('addItemFilter', () => {
  let instance: Choices;

  const press = (value: string): void => {
    instance.input.element.focus();
    instance.input.value = value;
    instance.input.element.dispatchEvent(new Event('input', { bubbles: true }));
    instance.input.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  };

  afterEach(() => {
    delete Choices.defaults.options.addItemFilter;
    instance.destroy();
    document.body.innerHTML = '';
  });

  it.each([/^a/, /^a/g, /^A/gi, '^a'])('tests each value from its start with %s', (addItemFilter) => {
    document.body.innerHTML = '<input type="text">';
    instance = new Choices('input', { addItemFilter });
    ['a1', 'a2', 'b', 'a3'].forEach(press);

    expect(instance.getValue(true)).to.deep.equal(['a1', 'a2', 'a3']);
  });

  it.each([/^a/, '^a'])('accepts %s as a default option', (addItemFilter) => {
    Choices.defaults.options.addItemFilter = addItemFilter;
    document.body.innerHTML = '<input type="text">';
    instance = new Choices('input');
    ['a', 'b'].forEach(press);

    expect(instance.getValue(true)).to.deep.equal(['a']);
  });
});
