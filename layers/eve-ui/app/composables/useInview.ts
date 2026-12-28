const useInview = () => {
    console.info('useInview')
    
    const options = {
      root: null,
      // Wait until the element is properly inside the viewport before revealing it.
      rootMargin: "0px 0px -5% 0px",
      threshold: 0.25,
    };
    const callback:IntersectionObserverCallback = (entries:IntersectionObserverEntry[], observer:IntersectionObserver) => {
      // console.info('entries',entries);

      // target element:
      //   entry.boundingClientRect
      //   entry.intersectionRatio
      //   entry.intersectionRect
      //   entry.isIntersecting
      //   entry.rootBounds
      //   entry.target
      //   entry.time
      entries.forEach( (entry:IntersectionObserverEntry) => {
        const target = entry.target
        // console.info('target',target);

        if (entry.isIntersecting) {
          target.classList.add('in')
          // Reveal once and keep the final position. Reversing the animation
          // while the card is still partly visible looks like a jump.
          observer.unobserve(target)
        }
      })

    }

    let observer = new IntersectionObserver(callback, options);
    let targets:HTMLElement[] = document.querySelectorAll(".inview");
    if (targets?.length) {
      targets.forEach( target => {
        observer.observe(target)
      })
    }

}

export default useInview