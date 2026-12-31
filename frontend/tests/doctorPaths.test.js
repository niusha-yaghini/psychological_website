import test from "node:test";
import assert from "node:assert/strict";
import { doctorPath, doctorQuery, doctorReturn } from "../src/pages/Landing/doctorPaths.js";

test("only the public doctor identifier travels through login and signup", () => {
  const query = doctorQuery({ pathname: "/doctors/27", search: "?other=private" });
  assert.equal(query, "?doctor=27");
  assert.equal(doctorQuery({ pathname: "/signup", search: query }), query);
  assert.equal(doctorReturn(query), "/doctors/27");
  for (const value of ["", "0", "-3", "2147483648", "//other", "1/2", "1e2", "01", "1?x"]) {
    assert.equal(doctorPath(value), "");
    assert.equal(doctorReturn("?doctor=" + encodeURIComponent(value)), "");
  }
});
