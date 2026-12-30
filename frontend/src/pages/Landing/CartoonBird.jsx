import PropTypes from "prop-types";
import s from "./CartoonBird.module.css";

function Bird({ pose }) {
  const listening = pose === "listen";
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path fill="#124b43" d="M259 292Q205 329 106 310Q119 339 195 349Q156 355 137 349C153 376 225 376 280 339Z"/>
      <path fill="none" stroke="#203f36" strokeWidth="6" d="M324 338l-9 37 17 2m25-35-2 36 17 1"/>
      <path fill="#165c50" d="M306 133c-1-24-14-41-34-46 6 24 16 32 34 46M302 131c-24-29-44-22-57-17 19 14 35 16 57 17"/>
      <path fill="#228270" d="M186 319C229 299 225 237 239 191C254 136 291 108 342 108C409 108 449 150 451 216C454 306 414 361 335 361C280 361 235 337 186 319Z"/>
      <path fill="#fffae9" d="M272 346C332 351 355 295 347 239C339 182 369 149 406 157C433 163 451 188 452 216C455 307 415 362 335 362Q303 362 272 346"/>
      <path fill="#eca43d" d="M446 205Q465 209 480 222L449 228Q444 218 446 205"/>
      <path fill="#ca7234" d="M449 228L480 222L448 237Z"/>
      {listening ? <path d="M398 205q11 17 26 1" stroke="#173c34" strokeWidth="5.5" fill="none"/> :
        <ellipse cx="414" cy="205" rx="6" ry="9" fill="#143f35"/>}
      <ellipse cx="394" cy="234" rx="15" ry="9" fill="#f3ae83" transform="rotate(-8 394 234)"/>
      {pose === "read" && <g stroke="#113e37" strokeWidth="5" fill="none">
        <circle cx="414" cy="205" r="26"/>
        <path d="M388 202l-67-11m119 14q8-5 15 0"/>
      </g>}
      <path fill="#125346" d="M331 290C325 331 239 343 165 300C218 306 236 248 285 248C317 248 335 267 331 290Z"/>
      <path fill="#186855" d="M165 300C218 306 236 248 285 248Q326 248 331 282Q291 258 251 287Q208 315 165 300"/>
      <g fill="none" stroke="#7ab399" strokeWidth="3.5">
        <path d="M221 309q26-3 43-20m-10 26q18-4 30-19m-4 18q13-5 20-15"/>
      </g>
      <path fill="none" stroke="#dddeba" strokeWidth="4" d="M386 282l-5 7m22-12-5 7m18-15-4 7m-17 19-4 7m-17 0-5 7"/>
      {listening && <g>
        <path fill="none" stroke="#123f37" strokeWidth="18" d="M308 211C292 57 410 34 435 168"/>
        <path fill="none" stroke="#f4b451" strokeWidth="12" d="M304 201C288 52 407 37 432 154"/>
        <g transform="rotate(-12 312 211)">
          <rect x="293" y="160" width="72" height="103" rx="34" fill="#103f39"/>
          <rect x="264" y="159" width="84" height="105" rx="40" fill="#da8233"/>
          <rect x="258" y="159" width="81" height="100" rx="38" fill="#ffc15d"/>
          <path d="M272 194q5-17 22-21" fill="none" stroke="#ffdfa1" strokeWidth="6"/>
          <path d="M283 208v5m10-15v25m11-31v36m10-27v17" fill="none" stroke="#95501f" strokeWidth="4.5"/>
        </g>
      </g>}
    </g>
  );
}

const poseType = PropTypes.oneOf(["listen", "talk", "read"]);
Bird.propTypes = { pose: poseType.isRequired };

function Perch() {
  return (
    <g fill="none" stroke="var(--kook-branch,#256051)" strokeWidth="3.6" strokeLinecap="round">
      <path d="M10 353C62 379 133 387 169 400C227 421 210 361 178 381C116 421 220 363 316 375S475 386 554 349C630 312 568 265 551 308C530 269 485 305 539 342Q579 370 661 351"/>
      <path d="M80 376Q64 342 37 335m577 22q20-9 27-32"/>
      <path d="M63 353Q32 356 22 327Q53 327 63 353M74 364Q53 337 76 309Q92 335 74 364M638 334Q627 306 657 295Q661 321 638 334" fill="var(--kook-branch,#256051)" stroke="none"/>
    </g>
  );
}

function Books() {
  return (
    <g>
      <path fill="#185548" d="M154 376h341a21 21 0 0 1 0 42H154z"/>
      <path fill="#fff9e7" d="M154 383h339a14 14 0 0 1 0 28H154q12-14 0-28"/>
      <path fill="#f4b854" d="M553 418H195a17 17 0 0 0 0 34h358z"/>
      <path fill="#fff9e7" d="M553 424H207a11 11 0 0 0 0 22h346q-7-11 0-22"/>
      <path fill="#c46138" d="M427 430h32v39l-15-12-17 12Z"/>
    </g>
  );
}

export default function CartoonBird({ pose = "listen" }) {
  const reading = pose === "read";
  return (
    <svg className={s.kook} viewBox={reading ? "0 0 680 480" : "0 0 680 452"} fill="none" aria-hidden="true">
      <path fill="var(--kook-halo,#deefe4)" d="M129 374C51 296 88 135 205 70C309 13 470 25 544 116C619 208 591 329 512 367C423 410 203 448 129 374Z"/>
      <circle cx="181" cy="145" r="52" fill="#f9cb75"/>
      <path fill="#fffcf2" d="M86 176q4-14 30-15q9-27 40-24q24 1 33 23q20-3 35 16ZM427 128q8-11 30-12q12-26 41-18q17 4 22 18q29 1 33 12Z"/>
      <path d="M90 236q15 0 21 12q4-14 21-17m6-22q10-2 16 6q4-10 16-11" stroke="#448573" strokeWidth="3" strokeLinecap="round"/>
      <path fill="#efab47" d="M592 129q2 21 17 23q-15 2-17 24q-2-22-17-24q15-2 17-23M563 154q1 14 11 15q-10 1-11 15q-2-14-11-15q9-1 11-15"/>
      {reading ? <Books/> : <Perch/>}
      <Bird pose={pose} />
      {pose === "listen" ? (
        <g className={s.voice} stroke="#31836b" strokeWidth="6" strokeLinecap="round">
          <path d="M504 220v8m14-25v38m14-53v68m14-47v26m14-17v8"/>
        </g>
      ) : reading ? (
        <path stroke="#31836b" strokeWidth="6" strokeLinecap="round" d="M496 194l15-14m-7 32 25-6m-24 25 17 4"/>
      ) : (
        <g transform="translate(508 214) rotate(9)">
          <path fill="#fffefa" d="M-25 16L-6 2C-29-51 64-67 70-18C74 19 35 28 8 13Z"/>
          <path fill="#e28a50" d="M29 5C-11-18 17-36 29-19C42-37 67-14 29 5"/>
        </g>
      )}
    </svg>
  );
}

CartoonBird.propTypes = { pose: poseType };
