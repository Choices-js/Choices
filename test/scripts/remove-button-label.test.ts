import { describe, expect, it } from 'vitest';
import Choices from '../../src';

describe('label of the remove button', () => {
  it('is not escaped twice by a custom function', () => {
    document.body.innerHTML = '<input type="text" value="A & B">';
    const instance = new Choices('input', {
      removeItemButton: true,
      removeItemLabelText: (value) => `Delete "${value}"`,
    });
    expect(instance.itemList.element.querySelector('button')!.getAttribute('aria-label')).to.equal('Delete "A & B"');

    instance.destroy();
    document.body.innerHTML = '';
  });

  it.each(["Tom & Jerry's", '<b>', '&amp;'])('has the text of the item as it is shown with %s', (text) => {
    document.body.innerHTML = '<input type="text">';
    const instance = new Choices('input', { removeItemButton: true });
    instance.setValue([text]);
    instance.input.element.focus();
    instance.input.value = `${text}2`;
    instance.input.element.dispatchEvent(new Event('input', { bubbles: true }));
    instance.input.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    const items = Array.from(instance.itemList.element.children);
    expect(items.map((item) => item.firstChild!.textContent)).to.deep.equal([text, `${text}2`]);
    expect(items.map((item) => item.querySelector('button')!.getAttribute('aria-label'))).to.deep.equal([
      `Remove item: ${text}`,
      `Remove item: ${text}2`,
    ]);

    instance.destroy();
    document.body.innerHTML = '';
  });
});
