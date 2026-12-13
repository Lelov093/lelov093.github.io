import { easeBetween as ease } from './charge.js';
export { drawUnwrapping } from './unwrapping.js';

/* A folded-paper box in axonometric projection. The lid, ribbon and lining
   are separate so that light can escape between the moving pieces. */
export const giftArt = `<svg viewBox="0 0 340 300" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="sl-front" x2=".8" y2="1" gradientUnits="objectBoundingBox">
      <stop stop-color="#667b9a"/><stop offset=".27" stop-color="#354966"/><stop offset=".7" stop-color="#223351"/><stop offset="1" stop-color="#415875"/>
    </linearGradient>
    <linearGradient id="sl-side" x2=".9" y2=".7">
      <stop stop-color="#334764"/><stop offset=".52" stop-color="#1a2945"/><stop offset="1" stop-color="#485873"/>
    </linearGradient>
    <linearGradient id="sl-paper" x2=".8" y2="1">
      <stop stop-color="#a7b7cb"/><stop offset=".32" stop-color="#7586a1"/><stop offset=".77" stop-color="#4b607a"/><stop offset="1" stop-color="#8291a7"/>
    </linearGradient>
    <linearGradient id="sl-silk" x1="0" x2=".85" y1=".12" y2=".94">
      <stop stop-color="#756049"/><stop offset=".16" stop-color="#ebcc9d"/><stop offset=".28" stop-color="#fff0d4"/><stop offset=".43" stop-color="#bea17e"/><stop offset=".59" stop-color="#8d7057"/><stop offset=".79" stop-color="#e0bb8e"/><stop offset="1" stop-color="#fff0d0"/>
    </linearGradient>
    <linearGradient id="sl-band">
      <stop stop-color="#957d64"/><stop offset=".12" stop-color="#efd9ac"/><stop offset=".3" stop-color="#baa183"/><stop offset=".74" stop-color="#e1caa7"/><stop offset="1" stop-color="#88715e"/>
    </linearGradient>
    <radialGradient id="sl-cosmos"><stop stop-color="#fcf0c9"/><stop offset=".18" stop-color="#b7cfea"/><stop offset=".48" stop-color="#5a629c"/><stop offset="1" stop-color="#152642"/></radialGradient>
    <radialGradient id="sl-lining" cx=".52" cy=".73" r=".71"><stop stop-color="#fff2ce"/><stop offset=".27" stop-color="#f1c384"/><stop offset=".63" stop-color="#9a714d"/><stop offset="1" stop-color="#493f47"/></radialGradient>
    <radialGradient id="sl-reflection" cx=".52" cy=".66" r=".56"><stop stop-color="#fffbee"/><stop offset=".3" stop-color="#ffe2aa" stop-opacity=".9"/><stop offset="1" stop-color="#ffc374" stop-opacity="0"/></radialGradient>
    <filter id="sl-beam-soft" x="-.4" y="-.4" width="1.8" height="1.8"><feGaussianBlur stdDeviation="6"/></filter>
    <pattern id="sl-stars" width="49" height="39" patternUnits="userSpaceOnUse" patternTransform="skewY(13)">
      <g fill="#e9d7b9"><path d="M8 6l.8 2.7 2.4.6-2.4.6L8 13l-.7-3.1-2.4-.6 2.4-.6z"/><circle cx="33" cy="22" r=".8"/><circle cx="41" cy="12" r=".45"/><circle cx="14" cy="35" r=".65"/></g>
    </pattern>
    <path id="sl-box" d="M54 136l115 33 117-39-5 99-112 42-111-36z"/>
    <path id="sl-lidtop" d="M46 122l116-39 132 36-124 44z"/>
  </defs>
  <use href="#sl-box" fill="url(#sl-front)" stroke="#93a2ad" stroke-width="1.3"/>
  <path d="M169 169l117-39-5 99-112 42z" fill="url(#sl-side)"/>
  <use href="#sl-box" fill="url(#sl-stars)" opacity=".8"/>
  <g fill="none" stroke="#b7ab95" opacity=".68" stroke-width=".8">
    <path d="M64 150l98 29 .5 83-98-31z M176 177l102-35-4 82-98 36z"/>
    <path d="M67 156l90 26 M180 179l93-32 M70 227l87 27 M182 252l88-32"/>
    <path d="M72 199l11-16 8 6 9-14m93 48 13-10 9 2 7-18"/>
  </g>
  <path class="sl-straps" d="M93 148l24 7 2 99-24-8z M220 152l24-8-3 100-23 9z" fill="url(#sl-band)"/>
  <path d="M52 136l110-38 125 33-118 42z" fill="url(#sl-cosmos)" stroke="#c3ae93" stroke-width="2"/>
  <path d="M52 136l110-38 125 33-118 42z" fill="url(#sl-stars)"/>
  <g class="sl-beam" fill="url(#sl-light)" filter="url(#sl-beam-soft)">
    <path d="M82 140Q113 76 41-35l66-30q66 122 75 219z"/>
    <path d="M128 151Q184 41 154-87l67 12q17 128-27 225z"/>
    <path d="M159 155Q242 68 259-48l55 9q-11 97-77 182z"/>
  </g>
  <defs><linearGradient id="sl-light" x1=".5" x2=".5" y1="1" y2="0"><stop stop-color="#e9dabc" stop-opacity=".85"/><stop offset=".48" stop-color="#b7caff" stop-opacity=".26"/><stop offset="1" stop-color="#bacfff" stop-opacity="0"/></linearGradient></defs>
  <g class="sl-lid">
    <g class="sl-wrapping">
    <use href="#sl-lidtop" fill="url(#sl-paper)" stroke="#c6c6bf" stroke-width="1"/>
    <use href="#sl-lidtop" fill="url(#sl-stars)" opacity=".9"/>
    <path d="M46 122l124 40 124-43-1 17-124 44-122-40z" fill="url(#sl-front)" stroke="#c5b399" stroke-width="1.1"/>
    <path d="M169 162l125-43-1 17-124 44z" fill="url(#sl-side)"/>
    <path d="M49 136l120 38 122-42" fill="none" stroke="#bdad91" stroke-width=".85"/>
    <g class="sl-laces">
    <path d="M90 136l22 7 130-43-25-7z M104 102l-23 8 142 34 24-8z" fill="url(#sl-silk)"/>
    <path d="M90 136l22 7v18l-22-7z M223 144l24-8-.4 17-24 9z" fill="url(#sl-band)"/>
    </g>
    <g class="sl-bow">
      <path d="M167 115c-14-23-49-46-69-43-16 2-13 23 4 30 18 9 43 11 65 13z" fill="url(#sl-silk)" stroke="#e4cbaa"/>
      <path d="M157 109c-25-6-54-13-60-28-7 15 24 25 60 28z" fill="#675448"/>
      <path d="M164 113c4-23 27-58 47-62 19-4 24 12 14 29-11 17-36 27-61 33z" fill="url(#sl-silk)" stroke="#e5cfac"/>
      <path d="M171 107c18-28 33-43 49-48-3 18-20 36-49 48z" fill="#84694f"/>
      <path d="M172 106c20-11 39-27 48-47" fill="none" stroke="#f1dbb3" stroke-width="1.8"/>
      <path d="M163 114c-14 10-29 13-39 26s-6 36-20 48l2-14-15 4c14-12 11-32 24-46 11-11 28-14 48-18z" fill="url(#sl-silk)" stroke="#d5bb95"/>
      <path d="M168 110c20 1 29 10 45 10s28-5 32-12c0 12-7 26-27 27-23 2-31-16-50-18z" fill="url(#sl-silk)" stroke="#ceb48e"/>
      <path d="M156 105q6-5 15-3l7 13q-5 8-16 6z" fill="url(#sl-silk)" stroke="#cdb493"/>
    </g>
    <g class="sl-pendant">
    <path d="M171 117q25 12 12 40t3 40" fill="none" stroke="#dcc398" stroke-width="1.6"/>
    <path d="M186 186l3 9 9 2-8 5-2 10-4-9-9-2 8-6z" fill="url(#sl-silk)" stroke="#edd8b1"/>
    </g>
    </g>
    <g class="sl-lining">
      <path d="m47 139 116-44 130 41-124 49z" fill="#5b4c45" stroke="#ebce9d" stroke-width="2"/>
      <path d="m53 138 110-37 123 35-117 43z" fill="url(#sl-lining)" stroke="#9c805d" stroke-width="1.6"/>
      <path d="m65 138 98-32 109 30-103 38z" fill="url(#sl-stars)" stroke="#e4c391" stroke-width=".8"/>
      <path class="sl-reflection" d="m53 138 110-37 123 35-117 43z" fill="url(#sl-reflection)"/>
      <g transform="translate(168 138) scale(1 .48) rotate(-4)" fill="none" stroke="#fff1c6" stroke-width="1.2">
        <ellipse rx="28" ry="21"/><path d="m0-18 3 13 11-6-8 9 15 3-15 2 8 10-12-7-2 14-3-14-11 7 8-10-15-2 15-3-8-9 11 6z"/>
      </g>
    </g>
  </g>
</svg>`;

// Pose both faces of the lid on the same clock as the emitted starlight.
export function animateGift(gift) {
  const part=name=>gift.querySelector('.sl-'+name);
  const lid=part('lid'), wrap=part('wrapping'), bow=part('bow'), lining=part('lining');
  const reflection=part('reflection'), beam=part('beam');
  const pendant=part('pendant'), straps=part('straps'), laces=part('laces');
  let previous=-1;
  return time=>{
    const t=Math.min(3.14,time);
    if(t===previous) return;
    previous=t;
    const pull=ease(t,.47,.73)*(1-ease(t,.76,.98));
    const loose=ease(t,.74,1.16), lift=ease(t,1.08,1.94), flip=ease(t,1.22,1.86), fly=ease(t,1.72,2.43);
    // Follow the knot with the fabric until the canvas strands take its place.
    bow.setAttribute('transform',`translate(165 ${110-29*loose}) rotate(${-7*loose+pull*2*Math.sin(t*54)}) scale(${1-.08*pull+.48*loose} ${1+.05*pull-.55*loose}) translate(-165 -110)`);
    bow.style.opacity=1-ease(t,.84,1.14);
    pendant.style.opacity=1-ease(t,.75,.89);
    laces.style.opacity=1-ease(t,.89,1.16);
    straps.setAttribute('transform',`translate(0 148) scale(1 ${1-ease(t,.78,1.13)}) translate(0 -148)`);
    lid.setAttribute('transform',`translate(${-20*lift-92*fly} ${4*pull-67*lift-78*fly}) rotate(${-10*lift-25*fly} 165 134)`);
    lid.style.opacity=1-ease(t,1.86,2.28);
    wrap.setAttribute('transform',`translate(0 136) scale(1 ${1-.62*flip}) translate(0 -136)`);
    lining.setAttribute('transform',`translate(0 140) scale(1 ${1.38*flip}) translate(0 -140)`);
    lining.style.opacity=flip;
    reflection.style.opacity=ease(t,1.2,1.64)*(1-.48*fly);
    beam.style.opacity=ease(t,1.19,1.69)*(1-ease(t,1.95,2.25));
    beam.setAttribute('transform',`translate(168 144) scale(${.55+.55*lift} ${.15+ease(t,1.24,1.95)}) translate(-168 -144)`);
  };
}
