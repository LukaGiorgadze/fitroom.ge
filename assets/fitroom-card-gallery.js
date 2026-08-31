class FitroomCardGallery extends HTMLElement {
  connectedCallback() {
    if (this.dataset.galleryReady === 'true') return;

    this.slides = Array.from(this.querySelectorAll('[data-gallery-slide]'));
    this.currentIndex = 0;
    this.previewing = false;

    this.querySelectorAll('[data-gallery-direction]').forEach((button) => {
      button.addEventListener('click', (event) => {
        this.previewing = false;
        this.show(this.currentIndex + Number(button.dataset.galleryDirection));

        if (event.detail > 0) button.blur();
      });
    });

    this.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch' || this.slides.length < 2 || this.currentIndex !== 0) return;
      this.previewing = true;
      this.show(1);
    });

    this.addEventListener('pointerleave', () => {
      if (!this.previewing) return;
      this.previewing = false;
      this.show(0);
    });

    this.dataset.galleryReady = 'true';
  }

  show(index) {
    if (!this.slides.length) return;

    this.currentIndex = (index + this.slides.length) % this.slides.length;

    this.slides.forEach((slide, slideIndex) => {
      const active = slideIndex === this.currentIndex;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', active ? 'false' : 'true');
    });
  }
}

if (!customElements.get('fitroom-card-gallery')) {
  customElements.define('fitroom-card-gallery', FitroomCardGallery);
}
