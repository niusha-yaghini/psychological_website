import { useId } from "react";
import PropTypes from "prop-types";
import s from "./Kook.module.css";

// Small details shared across the five silhouettes.
function Eye() {
  return (
    <>
      <circle r="5.6" fill="#f3deac"/>
      <circle r="4.3" fill="#0b2928"/>
      <circle cx="1.5" cy="-1.5" r="1.3" fill="#fffdf3"/>
    </>
  );
}

function Olive() {
  return (
    <g>
      <path d="M1 193C48 166 48 52 157 10" stroke="currentColor" strokeWidth="2.6"/>
      <path fill="currentColor" d="M39 141Q1 122 9 61Q41 81 39 141M36 149Q62 91 125 100Q93 140 36 149M66 89Q41 54 74 9Q89 50 66 89M68 87Q113 42 160 58Q126 88 68 87M105 41Q129-4 184 3Q152 36 105 41"/>
      <path d="M40 143Q24 108 20 89M40 146Q67 120 92 112M66 89Q64 53 70 33M68 86Q105 67 131 63M104 42L153 14" stroke="#fdf1c8" strokeWidth="1.4" opacity=".65"/>
    </g>
  );
}

function Horizon() {
  return (
    <>
      <circle cx="341" cy="228" r="197" fill="var(--kook-sky,#e2ece1)"/>
      <path fill="#b9d1c1" d="M145 248Q184 216 242 240C361 288 406 172 535 194A197 197 0 0 1 145 248Z"/>
      <path fill="#83b09c" d="M162 310C261 242 409 359 535 262A197 197 0 0 1 162 310Z"/>
      <path fill="#4a8a78" d="M211 376C284 404 407 302 517 317A197 197 0 0 1 211 376Z"/>
    </>
  );
}

function Flight() {
  return (
    <>
      <Horizon/>
      <circle cx="487" cy="118" r="76" fill="#ecb45f"/>
      <path d="M397 71A101 101 0 1 1 539 205M97 242A243 243 0 0 1 204 29" stroke="#c39151" strokeWidth="1.5"/>
      <path d="M535 155h76m-93 9h52M69 252h82m-40 9h76" stroke="#c2a073" strokeWidth="1.7"/>
      <g transform="translate(427 214) rotate(6)" color="#497c60"><Olive/></g>
      <path d="M428 405Q469 352 448 281M446 376Q488 324 552 343" stroke="#a98041" strokeWidth="2.5"/>
      <g fill="#c5903e">
        <circle cx="448" cy="281" r="7"/><circle cx="552" cy="343" r="7"/>
        <circle cx="524" cy="339" r="5"/>
      </g>
      {/* Far wing and forked tail */}
      <path className={s.deep} d="M337 230C332 146 322 60 246 10C331 28 386 97 387 177Z"/>
      <path className={s.jade} d="M274 26Q358 83 359 189L387 177Q382 78 274 26"/>
      <path className={s.deep} d="M289 242C202 293 154 338 23 343C106 361 175 332 225 313Q196 378 114 430C214 394 236 322 295 291Z"/>
      <path className={s.jade} d="M281 272Q202 354 114 430Q212 376 263 290L173 325Z"/>
      {/* Body, cream underside and russet throat */}
      <path className={s.ink} d="M221 303C281 254 299 209 363 167C401 142 424 115 463 154L489 151L461 165C424 241 346 285 221 303Z"/>
      <path className={s.ivory} d="M239 298C318 270 320 225 382 209Q423 202 447 189Q392 282 239 298"/>
      <path className={s.copper} d="M391 200Q434 192 461 165Q448 193 426 211Q407 213 391 200"/>
      <path fill="#d3884e" d="M426 136Q444 135 463 154L450 155Z"/>
      <g transform="translate(436 158)"><Eye/></g>
      {/* Swept near wing. The long primaries share a scalloped trailing edge. */}
      <path className={s.deep} d="M380 210C314 82 206 57 43 66Q85 91 151 107Q120 106 88 98Q137 132 190 139Q153 139 133 134Q173 164 221 168Q198 170 176 165Q208 193 248 196L217 197Q241 219 272 220L248 226Q304 291 380 210Z"/>
      <path className={s.ink} d="M43 66C200 64 252 138 287 181Q322 220 380 210C314 82 206 57 43 66Z"/>
      <path className={s.jade} d="M137 75C264 90 303 204 380 210Q325 133 262 106Q211 81 137 75"/>
      <g className={s.quill}>
        <path d="M111 90Q210 112 258 168M153 122Q220 136 258 181M184 151Q235 165 274 200M224 183Q256 192 288 215"/>
        <path d="M300 213q19 15 38 11m-49-2q14 12 27 13m-39-5 12 7"/>
      </g>
      <path className={s.gold} d="M149 79C257 82 289 181 366 205"/>
    </>
  );
}

function Reflection() {
  return (
    <>
      <circle cx="331" cy="213" r="177" fill="#dbe8db"/>
      <circle cx="420" cy="120" r="66" fill="#ecba6c"/>
      <path d="M470 121h102m-78 10h39" stroke="#ad995f" strokeWidth="2"/>

      <path fill="#a2c2ad" d="M162 255Q263 272 312 232T508 212A177 177 0 0 1 162 255"/>
      <path fill="#f2f6ed" d="M172 285Q344 308 496 276Q489 311 454 340L330 407 206 340Q182 317 172 285"/>
      <path fill="#85b5a7" d="M64 341Q177 317 301 336T636 341Q443 445 64 341"/>
      <g transform="translate(490 207) scale(.68)" color="#387562"><Olive/></g>
      <path fill="#377967" d="M103 340Q235 329 392 350Q253 372 103 340"/>
      <path fill="#366e5e" d="M116 336Q166 272 267 285Q329 272 357 339Z"/>
      <path className={s.ink} d="M116 336Q205 334 246 300Q325 291 357 339Z"/>
      <path d="M293 244l-12 48-16 5m60-42-14 40 14 6" stroke="#173832" strokeWidth="4"/>
      <path className={s.deep} d="M263 178Q147 162 37 75Q87 147 188 186L51 154Q130 204 261 209Z"/>
      <path className={s.ink} d="M175 178C313 173 340 187 394 230Q442 266 439 299L426 339L417 309C380 288 331 287 291 254Q233 205 175 178"/>
      <path className={s.ivory} d="M229 204Q301 208 340 242Q368 269 404 276L417 309C380 288 331 287 291 254Z"/>
      <path className={s.copper} d="M375 266Q404 285 417 309L391 298Z"/>
      <g transform="translate(420 287)"><Eye/></g>
      <path className={s.deep} d="M363 227Q334 259 263 215Q185 165 147 140C264 159 343 134 363 227Z"/>
      <path className={s.jade} d="M147 140Q293 195 363 227C343 134 264 159 147 140"/>
      <path className={s.gold} d="M180 151Q275 178 336 210"/>
      <path className={s.quill} d="M245 190l54 21m-35-5l36 14m11-8 12 4m-9 5 9 2"/>
      <g strokeWidth="2.6">
        <ellipse cx="426" cy="341" rx="39" ry="5" stroke="#729f90"/>
        <path stroke="#488676" d="M354 336c-69 24 164 30 157 6M471 327q80 3 98 11"/>
        <path stroke="#fff9dd" d="M352 368h144m-94 10h58m-83 9h28"/>
      </g>
    </>
  );
}

function Conversation() {
  return (
    <>
      <circle cx="345" cy="223" r="191" fill="var(--kook-sky,#d4e6d9)"/>
      <circle cx="338" cy="103" r="55" fill="#ebb663"/>
      <path fill="#9dc0ae" d="M154 224Q260 258 368 220T534 198A191 191 0 0 1 154 224"/>
      <path fill="#538e7c" d="M191 336C287 360 426 274 514 313A191 191 0 0 1 191 336"/>
      <path d="M35 282Q310 365 645 258" stroke="#25544a" strokeWidth="7"/>
      <g color="#487862" transform="translate(548 203) scale(.5)"><Olive/></g>
      {/* A taller, listening bird */}
      <path className={s.deep} d="M192 249Q141 341 17 386Q94 377 156 336L75 426Q183 371 224 254Z"/>
      <path d="M210 265l-11 50 14 4m25-54-9 52 16 3" stroke="#182f2c" strokeWidth="4"/>
      <path className={s.ink} d="M146 309C184 220 140 126 237 112Q271 106 292 147L329 162L288 165C277 269 239 294 146 309Z"/>
      <path className={s.ivory} d="M163 304Q231 268 226 216Q222 175 288 165Q280 297 163 304"/>
      <path className={s.copper} d="M237 176L288 165Q285 181 281 193Q255 190 237 176"/>
      <g transform="translate(271 144)"><Eye/></g>
      <path className={s.deep} d="M219 166Q274 218 101 334Q146 276 166 202Q179 150 219 166"/>
      <path className={s.jade} d="M219 166Q196 180 173 237L101 334Q146 276 166 202Q179 150 219 166"/>
      <path className={s.gold} d="M146 276Q177 242 195 197"/>
      <path className={s.quill} d="M163 271l38-55m1-16 7-11m-2 20 7-12"/>
      {/* The second bird leans forward to answer */}
      <path className={s.deep} d="M497 250Q564 309 673 299Q616 324 557 314L654 363Q531 339 469 262Z"/>
      <path d="M449 258l7 42-11 4m36-50 13 39-12 5" stroke="#162b28" strokeWidth="4"/>
      <path className={s.jade} d="M556 293Q473 145 401 156Q387 157 365 177L333 184L363 192Q392 294 556 293"/>
      <path className={s.ivory} d="M363 192C446 192 381 275 547 293Q392 295 363 192"/>
      <path className={s.copper} d="M363 192L414 195Q407 213 376 219Z"/>
      <g transform="translate(389 176)"><Eye/></g>
      <path className={s.ink} d="M425 218Q450 154 521 226L582 276Q495 290 425 218"/>
      <path className={s.deep} d="M425 218Q476 237 582 276Q495 290 425 218"/>
      <path className={s.gold} d="M445 206Q485 247 553 267"/>
      <path className={s.quill} d="M471 211l11 8m5-9 9 8m-7 11 28 17"/>
    </>
  );
}

function Touchdown() {
  return (
    <>
      <Horizon/>
      <circle cx="210" cy="156" r="99" fill="#ebbb6b"/>
      <path d="M81 125h107m-44 12h72" stroke="#fff4d8" strokeWidth="2"/>
      {/* A braking turn with legs forward and both wings raised */}
      <path className={s.deep} d="M355 256C375 148 440 65 579 31Q540 69 479 102L536 83Q498 128 445 144L494 130Q453 187 422 192L449 188L388 254Z"/>
      <path className={s.jade} d="M355 256Q447 101 579 31Q392 88 355 256"/>
      <path className={s.quill} d="M410 173Q456 121 497 100M399 203Q423 165 455 150"/>
      <path className={s.deep} d="M330 277Q175 339 55 319Q131 360 246 330L102 402Q221 380 354 308Z"/>
      <path d="M342 294l43 49 24-7m-38-50 47 50 18-3" stroke="#283c32" strokeWidth="4"/>
      <path className={s.ink} d="M257 318Q340 208 408 180Q451 165 477 204L504 211L475 218Q428 316 257 318"/>
      <path className={s.ivory} d="M305 313Q363 288 391 250Q420 211 475 218Q426 308 305 313"/>
      <path className={s.copper} d="M413 220Q451 209 475 218L452 246Q430 248 413 220"/>
      <g transform="translate(453 201)"><Eye/></g>
      <path className={s.deep} d="M365 260C407 138 314 39 181 8Q235 60 244 92L196 55Q209 101 255 148L210 121Q226 165 267 194L232 178Q278 290 365 260"/>
      <path className={s.ink} d="M365 260Q319 117 181 8C314 39 407 138 365 260"/>
      <path className={s.jade} d="M365 260Q358 123 241 29C334 71 396 153 365 260"/>
      <path className={s.gold} d="M238 48Q338 133 353 227"/>
      <path className={s.quill} d="M233 103l61 74m-45-14 40 37m-23 4 25 19m19-25 9 16m-16-3 10 14"/>
      <path d="M268 359Q438 339 636 300" stroke="#28594a" strokeWidth="6"/>
      <g color="#396f58" transform="translate(511 187) scale(.74)"><Olive/></g>
    </>
  );
}

function Song() {
  return (
    <>
      <circle cx="339" cy="221" r="196" fill="#e1ecdc"/>
      <circle cx="274" cy="147" r="93" fill="#eab663"/>
      <path fill="#95bdad" d="M148 265Q347 342 533 193A196 196 0 0 1 148 265"/>
      <g color="#5c9080" transform="translate(414 217) scale(.91)"><Olive/></g>
      <path d="M66 303Q333 407 616 302" stroke="#b48b52" strokeWidth="6"/>
      <path d="M315 292l-15 60 15 3m40-61-9 60 12 1" stroke="#203835" strokeWidth="5"/>
      <path fill="#3c8e79" d="M271 264Q240 340 77 400Q165 401 235 354L133 447Q229 407 299 270Z"/>
      <path className={s.ink} d="M228 333C307 244 244 113 374 106L410 82L392 116L432 109L398 140C402 310 341 325 228 333"/>
      <path className={s.ivory} d="M229 333C325 294 313 171 398 140C402 310 341 325 229 333"/>
      <path className={s.copper} d="M339 171L399 139L395 187Q370 190 339 171"/>
      <g transform="translate(363 134)"><Eye/></g>
      <path className={s.deep} d="M340 211Q329 301 175 345Q239 287 261 219Q293 148 340 211Z"/>
      <path className={s.jade} d="M340 211Q278 199 263 260L175 345Q239 287 261 219Q293 148 340 211Z"/>
      <path className={s.gold} d="M215 320Q278 263 287 232"/>
      <path className={s.quill} d="M247 306l45-57m9-14 7-11m1 19 6-10"/>
      <g className={s.echo} stroke="#b88540" strokeWidth="3">
        <path d="M437 70q17 7 19 25M448 47q32 12 34 47M464 23q44 18 46 65"/>
      </g>
    </>
  );
}

const scenes = {
  flight: Flight,
  reflect: Reflection,
  talk: Conversation,
  land: Touchdown,
  sing: Song,
};

// Apply a single layer of print grain to the artwork, preserving transparent edges.
export default function Kook({ pose = "flight" }) {
  const grain = useId();
  const Illustration = scenes[pose];

  return (
    <svg className={s.kook} viewBox="0 0 680 452" fill="none" aria-hidden="true">
      <defs>
        <filter id={grain} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0"/>
          <feComposite in2="SourceAlpha" operator="in"/>
          <feComponentTransfer><feFuncA type="linear" slope=".14"/></feComponentTransfer>
          <feBlend in2="SourceGraphic" mode="soft-light"/>
        </filter>
      </defs>
      <g filter={`url(#${grain})`}><Illustration/></g>
    </svg>
  );
}

Kook.propTypes = { pose: PropTypes.oneOf(Object.keys(scenes)) };
