let el:Ref<null|HTMLElement> = ref(null)
let h:Ref<number> = ref(255)
let s:Ref<number> = ref(50)

export default function useTemplateColors ( _h=undefined, _s=undefined, _el=undefined ) {
  console.info('useTemplateColors', _h?.value, _s?.value, _el?.value )

  el.value = _el?.value ? _el.value : el.value
  h.value = _h?.value ? _h.value : h.value
  s.value = _s?.value ? _s.value : s.value

  // rootElement = el.value
  // h = _h.value
  // s = _s.value

  // if (!el || !el.value) {
  //   console.warn('useTemplateColors - element not initialized')
  //   return
  // }

  //  throw new Error('useTemplateColors - el must be HTMLElement');

  console.info('ok')

  if (!el.value || !(el.value instanceof HTMLElement)) {
    return {
      el,
      hue: h,
      saturation: s
    }
  }

  if (el) {
    const color1 = computed( () => `hsl(${h.value}, ${s.value - 15}%, 0%)` )
    const color1var = useCssVar('--color1', el, { initialValue: "hsl(125, 45%, 0%)" } )
    const color2 = computed( () => `hsl(${h.value}, ${s.value - 15}%, 10%)` )
    const color2var = useCssVar('--color2', el, { initialValue: "hsl(125, 45%, 10%)" })
    const color3 = computed( () => `hsl(${h.value}, ${s.value - 10}%, 20%)` )
    const color3var = useCssVar('--color3', el, { initialValue: "hsl(125, 45%, 20%)" })
    const color4 = computed( () => `hsl(${h.value}, ${s.value - 5}%, 30%)` )
    const color4var = useCssVar('--color4', el, { initialValue: "hsl(125, 45%, 30%)" })
    const color5 = computed( () => `hsl(${h.value}, ${s.value - 0}%, 40%)` )
    const color5var = useCssVar('--color5', el, { initialValue: "hsl(125, 50%, 40%)" })
    const color6 = computed( () => `hsl(${h.value}, ${s.value - 0}%, 50%)` )
    const color6var = useCssVar('--color6', el, { initialValue: "hsl(125, 50%, 50%)" })
    const color7 = computed( () => `hsl(${h.value}, ${s.value - 0}%, 60%)` )
    const color7var = useCssVar('--color7', el, { initialValue: "hsl(125, 50%, 60%)" })
    const color8 = computed( () => `hsl(${h.value}, ${s.value - 5}%, 70%)` )
    const color8var = useCssVar('--color8', el, { initialValue: "hsl(125, 45%, 70%)" })
    const color9 = computed( () => `hsl(${h.value}, ${s.value - 10}%, 80%)` )
    const color9var = useCssVar('--color9', el, { initialValue: "hsl(125, 45%, 80%)" })
    const color10 = computed( () => `hsl(${h.value}, ${s.value - 10}%, 90%)` )
    const color10var = useCssVar('--color10', el, { initialValue: "hsl(125, 45%, 90%)" })
    const color11 = computed( () => `hsl(${h.value}, ${s.value - 15}%, 95%)` )
    const color11var = useCssVar('--color11', el, { initialValue: "hsl(125, 45%, 95%)" })
    const color12 = computed( () => `hsl(${h.value}, ${s.value - 15}%, 100%)` )
    const color12var = useCssVar('--color12', el, { initialValue: "hsl(125, 45%, 100%)" })

    color1var.value = color1.value
    color2var.value = color2.value
    color3var.value = color3.value
    color4var.value = color4.value
    color5var.value = color5.value
    color6var.value = color6.value
    color7var.value = color7.value
    color8var.value = color8.value
    color9var.value = color9.value
    color10var.value = color10.value
    color11var.value = color11.value
    color12var.value = color12.value

    watch(color1, (value) => {
      color1var.value = value
    })
    watch(color2, (value) => {
      color2var.value = value
    })
    watch(color3, (value) => {
      console.info('watch color3')
      color3var.value = value
    })
    watch(color4, (value) => {
      color4var.value = value
    })
    watch(color5, (value) => {
      color5var.value = value
    })
    watch(color6, (value) => {
      color6var.value = value
    })
    watch(color7, (value) => {
      color7var.value = value
    })
    watch(color8, (value) => {
      color8var.value = value
    })
    watch(color9, (value) => {
      color9var.value = value
    })
    watch(color10, (value) => {
      color10var.value = value
    })
    watch(color11, (value) => {
      color11var.value = value
    })
    watch(color12, (value) => {
      color12var.value = value
    })

  }


  return {
    el,
    hue: h,
    saturation: s,
  }

}