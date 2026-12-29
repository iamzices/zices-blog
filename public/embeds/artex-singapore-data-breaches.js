// The interactive figure in posts/artex-singapore-data-breaches.md: an attack, as a trace and the graph it builds.

const nodes = {
  goal: ['Goal', 'Read staff-only records'],
  password: ['Fact', 'Password login, staff only'],
  codes: ['Fact', 'Emailed codes, open to anyone'],
  api: ['Fact', '/sessions needs a JWT'],
  jwt: ['Fact', 'JWT for a new account'],
  finding: ['Finding', '/sessions returns every agency’s records'],
}
const edges = [['goal', 'password'], ['goal', 'codes'], ['goal', 'api'], ['codes', 'jwt'], ['jwt', 'finding'], ['api', 'finding']]

const steps = [
  { log: [['operator', 'read records that only staff should see']], adds: ['goal'] },
  { log: [['planner', 'dispatch 3 tasks'], ['worker-1', 'map the login page'], ['worker-2', 'list the other login methods'], ['worker-3', 'probe the API']] },
  { log: [['worker-1', 'password login, sign-up closed'], ['worker-2', 'emailed codes, sign-up open'], ['worker-3', 'GET /sessions → 401']], adds: ['password', 'codes', 'api'] },
  { log: [['planner', 'dispatch 1 task'], ['worker-4', 'sign up with an emailed code']] },
  { log: [['worker-4', 'account created, JWT issued']], adds: ['jwt'] },
  { log: [['planner', 'dispatch 1 task'], ['worker-5', 'retry the API with the JWT']] },
  { log: [['worker-5', 'GET /sessions → 200, all agencies']], adds: ['finding'] },
  { log: [['reporter', 'broken access control, 3 steps to reproduce']] },
]

class ArtexRun extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return
    this.attachShadow({ mode: 'open' }).innerHTML = `
      <style>
        :host { display: block; color: #242424; font: 14px/1.4 Inter, system-ui, sans-serif; letter-spacing: 0; text-align: left; }
        * { box-sizing: border-box; margin: 0; }
        .frame { overflow: hidden; border: 1px solid #d9d9d9; border-radius: 8px; background: #fff; }
        .title { color: #6b6b6b; font-size: 12px; font-weight: 600; }
        .mono { font: 12.5px/1.6 ui-monospace, Menlo, Consolas, monospace; }
        .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; padding: 10px 16px; background: #f9f9f9; }
        button { padding: 5px 12px; border: 1px solid #bdbdbd; border-radius: 6px; background: #fff; color: inherit; font: 500 13px/1.4 Inter, system-ui, sans-serif; cursor: pointer; }
        button:hover:not(:disabled) { border-color: #242424; }
        button:disabled { opacity: .4; cursor: default; }
        :focus-visible { outline: 2px solid #2a78d6; outline-offset: 2px; }
        @media (max-width: 560px) { .mono { font-size: 11px; } .bar { padding: 10px 12px; } }
        .panes { display: grid; grid-template-columns: 1fr 1fr; }
        .trace { padding: 14px 16px; background: #1d1d1d; color: #f2f2f2; }
        .trace .title { color: #a8a8a8; }
        ol { margin-top: 8px; padding: 0; list-style: none; }
        li { display: grid; grid-template-columns: 5.6em 1fr; transition: opacity .3s; }
        li.later { visibility: hidden; opacity: 0; }
        li.past { opacity: .7; }
        li b { font-weight: 400; }
        .operator { color: #fff; } .planner { color: #ffd766; } .worker { color: #8fb8f5; } .reporter { color: #ffa98c; }
        .graph { position: relative; display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px 8px; align-content: space-between; padding: 14px 16px 18px; }
        .graph .title { grid-column: 1 / -1; margin-bottom: -14px; }
        .node { position: relative; padding: 7px 9px; border: 1.5px solid #2a78d6; border-radius: 6px; background: #eef4fd; font-size: 12.5px; line-height: 1.35; transition: opacity .4s; }
        .node small { display: block; color: #595959; font-size: 11px; }
        .goal, .finding { grid-column: 1 / -1; }
        .goal { border-color: #b98a00; background: #fff7dd; }
        .finding { border-color: #d9480f; background: #fff0ea; }
        .jwt { grid-column: 2; }
        svg { position: absolute; inset: 0; width: 100%; height: 100%; stroke: #8a8a8a; stroke-width: 1.5; }
        path { transition: opacity .4s; }
        .later { opacity: 0; }
        .bar { border-top: 1px solid #d9d9d9; }
        .count { margin-left: auto; color: #6b6b6b; font-size: 13px; font-variant-numeric: tabular-nums; }
        @media (max-width: 560px) {
          .panes { grid-template-columns: 1fr; }
          .trace, .graph { padding: 12px; }
          .graph { gap: 20px 6px; }
          .node { padding: 6px 7px; font-size: 12px; }
        }
        @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
      </style>
      <div class="frame" role="group" aria-label="An example attack, one step at a time">
        <div class="panes">
          <div class="trace">
            <p class="title">Example trace</p>
            <ol class="mono">${steps.flatMap(({ log }, i) => log.map(([who, text]) => `<li data-step="${i}"><b class="${who.split('-')[0]}">${who}</b><span>${text}</span></li>`)).join('')}</ol>
          </div>
          <div class="graph">
            <svg aria-hidden="true">${edges.map(() => '<path/>').join('')}</svg>
            <p class="title">Knowledge graph</p>
            ${Object.entries(nodes).map(([id, [kind, text]]) => `<p class="node ${id}"><small>${kind}</small>${text}</p>`).join('')}
          </div>
        </div>
        <div class="bar">
          <button class="play"></button><button class="back">Back</button><button class="next">Next</button>
          <span class="count"></span>
        </div>
      </div>`

    this.$ = (selector) => this.shadowRoot.querySelector(selector)
    this.$$ = (selector) => this.shadowRoot.querySelectorAll(selector)
    this.$('.back').onclick = () => { this.stop(); this.show(this.step - 1) }
    this.$('.next').onclick = () => { this.stop(); this.show(this.step + 1) }
    this.$('.play').onclick = () => (this.timer ? this.stop() : this.play())
    new ResizeObserver(() => this.drawEdges()).observe(this.$('.graph'))

    // Plays once when it scrolls into view. Readers who prefer less motion get the finished graph.
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return this.show(steps.length - 1)
    this.show(0)
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      seen.disconnect()
      if (this.step === 0 && !this.timer) this.play()
    }, { threshold: 0.6 })
    seen.observe(this)
  }

  disconnectedCallback() { clearInterval(this.timer) }

  play() {
    this.timer = setInterval(() => {
      if (this.step === steps.length - 2) this.stop()
      this.show(this.step + 1)
    }, 1800)
    this.show(this.step === steps.length - 1 ? 0 : this.step)
  }

  stop() {
    clearInterval(this.timer)
    this.timer = null
    this.show(this.step)
  }

  show(step) {
    this.step = step
    const last = step === steps.length - 1
    this.known = new Set(steps.slice(0, step + 1).flatMap((s) => s.adds || []))
    for (const li of this.$$('li')) {
      li.classList.toggle('later', li.dataset.step > step)
      li.classList.toggle('past', li.dataset.step < step && !last)
    }
    for (const id in nodes) {
      this.$(`.${id}`).classList.toggle('later', !this.known.has(id))
      this.$(`.${id}`).ariaHidden = String(!this.known.has(id))
    }
    this.drawEdges()
    this.$('.play').textContent = this.timer ? 'Pause' : last ? 'Replay' : 'Play'
    this.$('.back').disabled = step === 0
    this.$('.next').disabled = last
    this.$('.count').textContent = `Step ${step + 1} of ${steps.length}`
  }

  // Every edge drops straight down, from the middle of whichever node is narrower.
  drawEdges() {
    edges.forEach(([from, to], i) => {
      const a = this.$(`.${from}`), b = this.$(`.${to}`)
      const narrow = b.offsetWidth > a.offsetWidth ? a : b
      const x = narrow.offsetLeft + narrow.offsetWidth / 2
      const path = this.$$('path')[i]
      path.setAttribute('d', `M${x} ${a.offsetTop + a.offsetHeight}V${b.offsetTop}`)
      path.classList.toggle('later', !this.known.has(from) || !this.known.has(to))
    })
  }
}

customElements.define('artex-run', ArtexRun)
