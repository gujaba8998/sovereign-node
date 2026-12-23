'use strict';
// ============================================================================
// The "Don't trust, verify" statue: the owner's own figurine (they design and
// sell it), redrawn as a pixel sprite. Model only: no name, price or poster art.
// It echoes a Buddha image, so treat it with respect: it cannot be shot, damaged,
// targeted or walked over, and nobody fights it. Don't turn it into an enemy,
// a pickup or a joke.
//
// 84x128. One string per row, letter = palette index (a=0), then an optional
// base-36 run length. '.' = empty.
// ============================================================================
const SHRINE_ROWS = `
.Z.2j4.6j5.W
.Z.j6.4j6.W
.Z.j6.4j7.V
.Z.j6.4j7.V
.Z.j6.4j7.V
.Z.j6.4j7.V
.Zj8.3j7.V
.SjP.V
.SjLij6.S
.RjV.Q
.RjCi3j4ijijA.P
.RjX.O
.Sji5j7i4jFi.N
.Si3hij7i3h5ijC.N
.Uhgij9hgf2g3hijAi.M
.Wj8ijh.3fg3hjAi.M
.Wij7iji.6fhij9i.M
.Wij5i3jh.7gi2j9.M
.Wijij3i3ji.7fjijij7.M
.Wiji7ji.7gjAi.M
.Wiji7ji.7ij8ijh.M
.Wij7iji.6jAijh.M
.Wiji7jEij3i2.N
.WjSg.N
.Wj2fj5fjAfj5fjg.O
.Wj3fj3fjCfj3fj2.P
.Wj4f3jEf3j4.O
.WjBi7jB.N
.Wji7jihghgh2ghi2ji2j7.M
.Wj2i5jijhf6g2hi2j9.L
.Wiji7jh.6efhijA.L
.Wiji7jh.8gi2jA.K
.Wj2i7ji.9i2jA.K
.Wji8ji.9ij6ij4.K
.Wji8jh.8gj3ij8.K
.Wj2i7ji.8jD.K
.Wji8j2.7j5i2j7.K
.Wji9jDi2j4ij.L
.Sj5i9jBi4j6.L
.Ri2j4iEj3i6j4iji.L
.Ri2j4iPjijh.M
.Ri2j4i6jiJjh.N
.Ji2.j2.3i2j4iQg.O
.Jji.ji.j.2h4jhi9h2i9hihg.Q
.Hi.ji.ji.j.3f6h2i5hg4hi5gfg.S
.Hji.ji.ji.ji.7fgji4hfe2fhi5g.U
.Hjihjihjihji.8hji4g.4i5j.V
.Hjihjihjihjih.7gji4g.4hi4j.V
.Hjihjihjihjih.3f5ji4g.4hi5hf5.P
.Hjihjihjihjih.3fijifi2h3g.4hih4ifijif.P
.HjAih.3fj2ifgf4gfg2fgf3g2ifj2if.P
.Hj8ij2i.3fhihfe3f2gi3gfg3f2ifhihf.P
.HjBi.j2f7gfghj2ihij3hgjf5.P
.Hj4ij5ih.j2fijifi3hi2j8hj2fijifj.O
.Hij2ij6ih.j2fj2ifjDij2ifj2ifj2.N
.Iij7ih.2j2fhihfjCij4fhihfj2h.M
.Ihij5ih2.2jif7j9i2j2f7j4.L
.Jghi3h2g.3i3jfijifj9ij3fijifi2j2ij.L
.Jfij3i2g2.2ihijfj2ifj7i2j4fj2ifi2ji2j2.K
.Jhij3i2g2.2h2i2fhihf4j4hj2f4hihfhiji2j2.K
.Jhij3i2g2h3ghif4ijifj3hij2fijif4hi2hij3.J
.Ji2j3i2g2h3ghi3gfj2ifj2hij3fj2ifj2h2jihij3.J
.Ij2gfg3iji2h2ghi3gfhihf4jf4hihfjighjihij3.J
.Ijhg4hj2ijh2g2hihgf4ijifjfijif4ihgijihij4.I
.Hj2hg4hj2i2hgfgh5g2fj2if3j2ifgi2hghi2h2ij5.H
.Hj2ig4iji4gfg2hi2hf3hihijihihfhi2g2i3h2j6.H
.Hj3hg2hj2i4f2giji3hgf4j2if4i2hghi3hij6.H
.Hj3ig2ij2ihi2fgiji2jihf3gfhihf2gi3g2hijhgi2ji2h2.H
.Hij3h2j2ih4gi6hg3f3j3fgi3hghi3g2ihg2hij.H
.Hij7h5ghi3hg2hig2f2j3fhi2hghi4g4hij3.H
.Hj7ig3h2gh3ghijih3gj5i2hg2i4hfghij6.G
.Iij4ihg3hgf2ghij2ihijhgjgjgji2g2hi2jigfhi5j3.G
.Jj3ihg7hij2ihi3hgijgjgjh2ghi3jhfghij3i2j2.G
.Jgihg6f2h4i5g2ij2gjgjhghi2hjig2ijA.F
.Lg7f2gh3ih6i2jgjgjg2ijij2hgijB.F
.Mh2ghgf3g3hg2hiji2hijgjgjhi4jh2jAij.G
.Nh2gfe2f3gh2ij3i4f5ijhiji2jBij.G
.Rfg2hij6ijih6i4jijCihi.G
.Qfg2hij6i3h2gfgfgi3jHh.G
.Lj2i2hihg2hi6h2i2hgf2ghi3jI.G
.EjGih4i3j2ih2i2j8ijF.F
.CjRi2hjBh2ijG.C
.AjWhg3hghi5g2ijG.B
.9ijPi3j4ihg4h6gfgi2jF.A
.9jRhghi2j5i3hg2hg2f2ijHi.8
.8ijRigfg3h5g8hjK.8
.8j9i6j3i4j6i2hf8g4h2ijMi.7
.7iji3j6i8j8i2j3ihihg7hj4ijIijh.7
.8ji4jJi2hj3ij4ij3ij8ij2iji8j4i4.7
.7gjih2i3jFi2h2ij2i2j3ij3hj4ij6i3h4i3j4ih2i2.7
.8jh5i7j5i3h2g2ij2i2j3i2j2h2ij3i2j8i4j6ih3i2.7
.8hihg2hGg2hij2ihj3i2ji2hi3j3i3jEi2h5i.7
.8fih2gIhj2ih2j3ihi2jg2j2i2j3ihi3j8i3h2g2hihg.7
.9ghihgf3gCij2ih2iji2h3i2g2iji3j3h3i9h3g3hih2g.7
.9fh2ihg2f9ghij2ih2giji3ghi2gi2hj2ihij3ihAg5i2h2ig.7
.Ag3hi2h2g5h2j4ihg2hi4g2ijh2j2i2j2h2ij4ih2g9hi3g2i.8
.Bg3h2ij9i3hg2hihi2hgh4j4i2j2h2ij6i2h6i2h2g2hg.8
.Ah2g5h2i6h4g2hihi2g2higfgi3jhgijih3i2jBhg5hg.8
.5j6ihgfg6hg2hg4hi2hihg2hg3fghAg3h2i2j2ij2ij2g3h4ij3.5
.4j4i3h2gfg9f2g2h3i4hijFi2hg2fg2h6i2h5g2hi2j2.4
.jZjZjC.
.jZjZjC.
.jZjZjC.
.jZjZjC.
.iZiZiC.
.iZiZiC.
.2gZgZgA.2
.5fZfZf4.5
.6hZhZh2.6
.5i2hZhZi2.5
.5i2hiZiXhi2.5
.5i2hjZjXhi2.5
.5i2hjn2j2n3jnj2njnjn3j3n3jn2j2njnjn3jn3j5njnjn3jn2j2njn3jnjnjhi2.5
.5i2hjnjnjnjnjn2jnjnj2nj5nj2njnjnjnjnj4nj6njnjnj3njnjnjnj3njnjhi2.5
.5i2hjnjnjnjnjnjn2j4nj5nj2n2j2njnjn3j2nj6njnjn2j2n2j2njn2j3nj2hi2.5
.5i2hjnjnjnjnjnj2nj4nj5nj2njnjnjnj3nj2nj2nj3njnjnj3njnjnjnj4nj2hi2.5
.5i2hjn2j2n3jnj2nj4nj5nj2njnjn3jn3j2nj2nj4nj2n3jnjnjnjnj4nj2hi2.5
.5i2hjZjXhi2.5
.5i2hZhZi2.5
.5i2hZhZi2.5
.5fZfZf4.5
.4gE.Z.DgE.4
.3jG.Z.BjG.3
.3iDh3.Z.BiDh3.3
.3iDh3.Z.BiDh3.3
.3iDh3.Z.BiDh3.3
.3gG.Z.BgG.3
.4fE.Z.DfE.4
`.trim().split('\n');
function paintShrine() {
  const p = new Pnt(86, 130);
  SHRINE_ROWS.forEach((row, y) => {
    let x = 0;
    for (const m of row.matchAll(/([a-p.])([0-9A-Z]*)/g)) {
      const n = m[2] ? parseInt(m[2], 36) : 1, c = m[1] === '.' ? -1 : m[1].charCodeAt(0) - 97;
      for (let i = 0; i < n; i++, x++) p.set(x + 1, y + 1, c, c === C.BTC); // the plaque lettering glows at night
    }
  });
  return p.outline(C.K);
}
