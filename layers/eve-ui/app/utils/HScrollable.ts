// Stolen from https://gist.github.com/AlexGh12/2a098a8f5e2fac5482b01776383125c4

export default class HorizontalScrollDragger {

  velocity = 2
  global = true
  slider:Element|undefined
  isDown = false
  preventClick = false
  startX = 0
  scrollLeft = 0

  constructor(element:Element|string) {

    if (element instanceof Element) {
      this.slider = element
    }
    if (typeof element === 'string') {
      this.slider = document.querySelector(element) ? document.querySelector(element) as Element : undefined
    }
    if (this.slider === undefined) {
      console.error('HorizontalScrollDragger: Element not found');
      return
    }

    // this.isDown = false;
    // this.preventClick = false;
    // this.startX;
    // this.scrollLeft;

    this.init();
  }

  init() {
    const slider = this.slider as Element

    slider.addEventListener('mousedown', (e) => this.handleMouseDown(e));
    if (this.global) {
      document.addEventListener('mouseup', () => this.handleMouseUp());
      document.addEventListener('mousemove', (e) => this.handleMouseMove(e));
    }
    else {
      slider.addEventListener('mouseup', () => this.handleMouseUp());
      slider.addEventListener('mousemove', (e) => this.handleMouseMove(e));
      // this.slider.addEventListener('mouseleave', () => this.handleMouseLeave());
    }
    slider.addEventListener('click', (e) => this.handleClick(e));
  }

  handleMouseDown(e) {
    const slider = this.slider as Element

    this.isDown = true;
    slider.classList.add('active');
    this.startX = e.pageX - slider.offsetLeft;
    this.scrollLeft = slider.scrollLeft;
    this.preventClick = false;
  }

  handleMouseLeave() {
    const slider = this.slider as Element

    // this.isDown = false;
    slider.classList.remove('active');
  }

  handleMouseUp() {
    const slider = this.slider as Element

    this.isDown = false;
    slider.classList.remove('active');
  }

  handleMouseMove(e) {
    const slider = this.slider as Element

    if (!this.isDown) return;
    e.preventDefault();
    const x = e.pageX - slider.offsetLeft;
    const walk = (x - this.startX) * this.velocity;
    slider.scrollLeft = this.scrollLeft - walk;
    // this.preventClick = true;
  }

  handleClick(e) {
    if (this.preventClick) {
      e.preventDefault();
    }
  }
}