import { ClassNames } from '../interfaces/class-names';
import { PassedElementType, PassedElementTypes } from '../interfaces/passed-element-type';
import { addClassesToElement, removeClassesFromElement } from '../lib/utils';

export default class Dropdown {
  element: HTMLElement;

  type: PassedElementType;

  classNames: ClassNames;

  isActive: boolean;

  _anchor: HTMLElement | null = null;

  _input: HTMLElement | null;

  _isFlipped: boolean = false;

  _listeners: AbortController | null = null;

  constructor({
    element,
    type,
    classNames,
    anchor = null,
    input = null,
  }: {
    element: HTMLElement;
    type: PassedElementType;
    classNames: ClassNames;
    anchor?: HTMLElement | null;
    input?: HTMLElement | null;
  }) {
    this.element = element;
    this.classNames = classNames;
    this.type = type;
    this.isActive = false;
    this._input = input;

    if (anchor && typeof element.showPopover === 'function') {
      element.setAttribute('popover', 'manual');
      this._anchor = anchor;
      new ResizeObserver(() => this.place()).observe(anchor);
    }
  }

  /**
   * Show dropdown to user by adding active state class
   */
  show(): this {
    addClassesToElement(this.element, this.classNames.activeState);
    if (this.type !== PassedElementTypes.Text) {
      this.element.setAttribute('aria-expanded', 'true');
    }
    this.isActive = true;

    if (this._anchor && this.element.isConnected) {
      this.element.showPopover();
      this.place(false);

      this._listeners = new AbortController();
      const options = { capture: true, passive: true, signal: this._listeners.signal };
      const place = (): void => this.place();
      window.addEventListener('scroll', place, options);
      // scroll events do not leave a shadow root
      this._anchor.getRootNode().addEventListener('scroll', place, options);
      window.visualViewport!.addEventListener('resize', place, options);
      window.visualViewport!.addEventListener('scroll', place, options);
    }

    return this;
  }

  /**
   * Hide dropdown from user
   */
  hide(): this {
    removeClassesFromElement(this.element, this.classNames.activeState);
    if (this.type !== PassedElementTypes.Text) {
      this.element.setAttribute('aria-expanded', 'false');
    }
    this.isActive = false;

    if (this._listeners) {
      this._listeners.abort();
      this._listeners = null;
      this.element.hidePopover();
    }

    return this;
  }

  place(isFlipped: boolean = this._isFlipped): void {
    if (!this._anchor || !this.isActive) {
      return;
    }
    this._isFlipped = isFlipped;

    const { top, bottom, left, width, height } = this._anchor.getBoundingClientRect();
    const { offsetTop, height: viewportHeight } = window.visualViewport!;
    const viewportBottom = offsetTop + viewportHeight;
    const spaceAbove = top - offsetTop;
    const spaceBelow = viewportBottom - bottom;
    const { style } = this.element;
    let space = Math.max(spaceAbove, spaceBelow, 0);
    let isAbove = isFlipped;
    let edge: number | undefined;
    style.maxHeight = `${space}px`;

    if (this._listeners) {
      const dropdownHeight = this.element.getBoundingClientRect().height;
      if (dropdownHeight > (isFlipped ? spaceAbove : spaceBelow)) {
        isAbove = spaceAbove > spaceBelow;
      }
      if (space < height && dropdownHeight > space - 1) {
        const inputEdge = this._input?.isConnected ? this._input.getBoundingClientRect().top : bottom;
        const visibleEdge = Math.min(inputEdge, viewportBottom - 1);
        if (visibleEdge - offsetTop > space) {
          isAbove = true;
          edge = visibleEdge;
          space = visibleEdge - offsetTop;
        }
      }
    }

    style.top = `${edge ?? (isAbove ? top : bottom)}px`;
    style.left = `${left}px`;
    style.width = `${width}px`;
    style.maxHeight = `${space}px`;
    style.marginTop = isAbove ? '1px' : '-1px';
    style.transform = isAbove ? 'translateY(-100%)' : '';
  }
}
