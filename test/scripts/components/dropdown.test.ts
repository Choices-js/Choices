import { expect, vi } from 'vitest';
import { DEFAULT_CLASSNAMES } from '../../../src';
import Dropdown from '../../../src/scripts/components/dropdown';
import { getClassNames } from '../../../src/scripts/lib/utils';

describe('components/dropdown', () => {
  let instance: Dropdown | null;
  let choicesElement: HTMLDivElement;

  beforeEach(() => {
    choicesElement = document.createElement('div');
    document.body.appendChild(choicesElement);
    instance = new Dropdown({
      element: choicesElement,
      type: 'text',
      classNames: DEFAULT_CLASSNAMES,
    });
  });

  afterEach(() => {
    document.body.innerHTML = '';
    instance = null;
  });

  describe('constructor', () => {
    it('assigns choices element to instance', () => {
      expect(instance).to.not.be.null;
      if (!instance) {
        return;
      }
      expect(instance.element).to.equal(choicesElement);
    });

    it('assigns classnames to instance', () => {
      expect(instance).to.not.be.null;
      if (!instance) {
        return;
      }
      expect(instance.classNames).to.deep.equal(DEFAULT_CLASSNAMES);
    });
  });

  describe('show', () => {
    let actualResponse;

    beforeEach(() => {
      expect(instance).to.not.be.null;
      if (!instance) {
        return;
      }
      actualResponse = instance.show();
    });

    afterEach(() => {
      expect(instance).to.not.be.null;
      if (!instance) {
        return;
      }
      instance.hide();
    });

    it('adds active class', () => {
      getClassNames(DEFAULT_CLASSNAMES.activeState).forEach((c) => {
        expect(instance).to.not.be.null;
        if (!instance) {
          return;
        }
        expect(instance.element.classList.contains(c)).to.equal(true);
      });
    });

    it('does not set an expanded attribute', () => {
      expect(instance).to.not.be.null;
      if (!instance) {
        return;
      }
      expect(instance.element.hasAttribute('aria-expanded')).to.equal(false);
    });

    it('sets expanded attribute for select dropdowns', () => {
      const selectInstance = new Dropdown({
        element: choicesElement,
        type: 'select-one',
        classNames: DEFAULT_CLASSNAMES,
      });

      selectInstance.show();

      expect(selectInstance.element.getAttribute('aria-expanded')).to.equal('true');
    });

    it('sets isActive instance flag', () => {
      expect(instance).to.not.be.null;
      if (!instance) {
        return;
      }
      expect(instance.isActive).to.equal(true);
    });

    it('returns instance', () => {
      expect(actualResponse).to.deep.equal(instance);
    });
  });

  describe('hide', () => {
    let actualResponse;

    beforeEach(() => {
      expect(instance).to.not.be.null;
      if (!instance) {
        return;
      }
      actualResponse = instance.hide();
    });

    afterEach(() => {
      expect(instance).to.not.be.null;
      if (!instance) {
        return;
      }
      instance.show();
    });

    it('adds active class', () => {
      getClassNames(DEFAULT_CLASSNAMES.activeState).forEach((c) => {
        expect(instance).to.not.be.null;
        if (!instance) {
          return;
        }
        expect(instance.element.classList.contains(c)).to.equal(false);
      });
    });

    it('does not set an expanded attribute', () => {
      expect(instance).to.not.be.null;
      if (!instance) {
        return;
      }
      expect(instance.element.hasAttribute('aria-expanded')).to.equal(false);
    });

    it('sets expanded attribute for select dropdowns', () => {
      const selectInstance = new Dropdown({
        element: choicesElement,
        type: 'select-one',
        classNames: DEFAULT_CLASSNAMES,
      });

      selectInstance.hide();

      expect(selectInstance.element.getAttribute('aria-expanded')).to.equal('false');
    });

    it('sets isActive instance flag', () => {
      expect(instance).to.not.be.null;
      if (!instance) {
        return;
      }
      expect(instance.isActive).to.equal(false);
    });

    it('returns instance', () => {
      expect(actualResponse).to.deep.equal(instance);
    });
  });

  describe('popover', () => {
    const create = (): Dropdown =>
      new Dropdown({
        element: choicesElement,
        type: 'select-one',
        classNames: DEFAULT_CLASSNAMES,
        anchor: document.body,
      });

    it('is not used if the browser has no support', () => {
      create().show().hide();
      expect(choicesElement.hasAttribute('popover')).to.equal(false);
      expect(choicesElement.hasAttribute('style')).to.equal(false);
    });

    describe('with support', () => {
      beforeEach(() => {
        choicesElement.showPopover = vi.fn();
        choicesElement.hidePopover = vi.fn();
        vi.stubGlobal(
          'IntersectionObserver',
          vi.fn(
            class {
              observe = vi.fn();

              disconnect = vi.fn();
            },
          ),
        );
        vi.stubGlobal('visualViewport', { offsetTop: 0, height: 600 });
      });

      afterEach(() => {
        vi.unstubAllGlobals();
      });

      it('shows and hides the popover with the dropdown', () => {
        const dropdown = create().show();
        expect(choicesElement.showPopover).toHaveBeenCalledTimes(1);
        dropdown.hide();
        expect(choicesElement.hidePopover).toHaveBeenCalledTimes(1);
      });

      it('does not throw if it is not in a document', () => {
        choicesElement.remove();
        create().show().hide();
        expect(choicesElement.showPopover).not.toHaveBeenCalled();
      });
    });
  });
});
