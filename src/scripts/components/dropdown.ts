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

  _onAnchorLeave: () => void;

  _visibility: IntersectionObserver | null = null;

  _frame: number | null = null;

  _layout: string = '';

  constructor({
    element,
    type,
    classNames,
    anchor = null,
    input = null,
    onAnchorLeave = (): void => {},
  }: {
    element: HTMLElement;
    type: PassedElementType;
    classNames: ClassNames;
    anchor?: HTMLElement | null;
    input?: HTMLElement | null;
    onAnchorLeave?: () => void;
  }) {
    this.element = element;
    this.classNames = classNames;
    this.type = type;
    this.isActive = false;
    this._input = input;
    this._onAnchorLeave = onAnchorLeave;

    if (anchor && typeof element.showPopover === 'function') {
      element.setAttribute('popover', 'manual');
      this._anchor = anchor;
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
      this._follow();
      this._watchVisibility();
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

    if (this._frame !== null) {
      this._visibility!.disconnect();
      cancelAnimationFrame(this._frame);
      this._frame = null;
      removeClassesFromElement(this._anchor!, this.classNames.flippedState);
      this.element.hidePopover();
    }

    return this;
  }

  place(isFlipped: boolean = this._isFlipped): void {
    if (!this._anchor || !this.isActive) {
      return;
    }
    this._isFlipped = isFlipped;

    const origin = this._getOrigin();
    const anchor = this._anchor.getBoundingClientRect();
    const control = new DOMRect(anchor.left - origin.left, anchor.top - origin.top, anchor.width, anchor.height);
    const viewport = window.visualViewport!;
    const viewportBottom = viewport.offsetTop + viewport.height;
    const gap = this._getGap();
    const usedByGap = Math.max(gap, 0);
    const spaceAbove = control.top - viewport.offsetTop - usedByGap;
    const spaceBelow = viewportBottom - control.bottom - usedByGap;
    const largestSpace = Math.max(spaceAbove, spaceBelow, 0);

    this.element.style.setProperty('--choices-control-width', `${control.width}px`);
    this.element.style.left = `${this._getLeft(control)}px`;
    this._attach(isFlipped ? control.top : control.bottom, isFlipped, largestSpace, gap);

    const isOpening = this._frame === null;
    if (isOpening) {
      return;
    }

    const dropdownHeight = this.element.getBoundingClientRect().height;
    const isCutOff = dropdownHeight > largestSpace - 1;
    const isControlTooTall = control.height > largestSpace;
    const fitsOnSide = dropdownHeight <= (isFlipped ? spaceAbove : spaceBelow);
    const inputEdge = Math.min(this._getInputTop(origin.top) ?? control.bottom, viewportBottom - 1);
    const spaceAboveInput = inputEdge - viewport.offsetTop - usedByGap;

    if (isCutOff && isControlTooTall && spaceAboveInput > largestSpace) {
      this._attach(inputEdge, true, spaceAboveInput, gap);
    } else if (!fitsOnSide) {
      const isAbove = spaceAbove > spaceBelow;
      this._attach(isAbove ? control.top : control.bottom, isAbove, largestSpace, gap);
    }
  }

  _follow(): void {
    const { left, top, width, height } = this._anchor!.getBoundingClientRect();
    const viewport = window.visualViewport!;
    const layout = [left, top, width, height, viewport.offsetTop, viewport.height].join();
    if (layout !== this._layout) {
      this._layout = layout;
      this.place();
    }
    this._frame = requestAnimationFrame(() => this._follow());
  }

  _watchVisibility(): void {
    let wasVisible = false;
    this._visibility = new IntersectionObserver((entries) => {
      const isVisible = entries[entries.length - 1].isIntersecting;
      if (wasVisible && !isVisible) {
        this._onAnchorLeave();
      }
      wasVisible = isVisible;
    });
    this._visibility.observe(this._anchor!);
  }

  _getInputTop(originTop: number): number | undefined {
    return this._input?.isConnected ? this._input.getBoundingClientRect().top - originTop : undefined;
  }

  // Safari on iOS measures and positions from different origins while the keyboard is open
  _getOrigin(): DOMRect {
    Object.assign(this.element.style, { top: '0', left: '0', marginTop: '0', transform: '' });

    return this.element.getBoundingClientRect();
  }

  // Resolves any unit to pixels
  _getGap(): number {
    this.element.style.marginTop = 'var(--choices-dropdown-gap, -1px)';

    return parseFloat(getComputedStyle(this.element).marginTop) || 0;
  }

  // A dropdown wider than its control starts at the same side, unless it would leave the page further than the control
  _getLeft(control: DOMRect): number {
    const { width } = this.element.getBoundingClientRect();
    const isRtl = getComputedStyle(this._anchor!).direction === 'rtl';
    const start = isRtl ? control.right - width : control.left;
    const min = Math.min(control.left, 0);
    const max = Math.max(control.right, document.documentElement.clientWidth) - width;

    return Math.max(min, Math.min(start, max));
  }

  _attach(edge: number, isAbove: boolean, maxHeight: number, gap: number): void {
    const { style } = this.element;
    const updateClasses = isAbove ? addClassesToElement : removeClassesFromElement;
    updateClasses(this._anchor!, this.classNames.flippedState);

    style.top = `${edge}px`;
    style.maxHeight = `${maxHeight}px`;
    style.marginTop = `${isAbove ? -gap : gap}px`;
    style.transform = isAbove ? 'translateY(-100%)' : '';
  }
}
