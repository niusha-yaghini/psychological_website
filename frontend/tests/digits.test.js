import assert from "node:assert/strict";
import test from "node:test";
import { toEnglishDigits, toPersianDigits } from "../src/utils/digits.js";

test("both dashboard digit alphabets preserve punctuation, zero and missing values", () => {
  assert.equal(toEnglishDigits("۱۴۰۵/٠٣/۲1"), "1405/03/21");
  assert.equal(toPersianDigits("١2:۳۰"), "۱۲:۳۰");
  assert.equal(toPersianDigits(0), "۰");
  assert.equal(toEnglishDigits(null), null);
  assert.equal(toPersianDigits(undefined), undefined);
});
