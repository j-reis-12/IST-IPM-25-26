class Target
{
  constructor(x, y, w, l, id, vid)
  {
    this.x      = x;
    this.y      = y;
    this.width  = w;
    this.label  = l;
    this.id     = id;
    this.vid    = vid;
    this.clickCount = 0;
  }
  
  resetclickCount(){
    this.clickCount == 0;
  }
  
  wasClicked(){
    this.clickCount++;
  }

drawClickMarkers()
{
  if (this.clickCount <= 0) return;

  let maxDots = 4;
  let shownDots = min(this.clickCount, maxDots);

  let markerSize = 6;
  let spacing = 9;

  let totalW = (shownDots - 1) * spacing;
  let startX = this.x - totalW / 2;

  // place them below the top colour strip
  let y = this.y - this.width * 0.18 - 15;

  fill(255);
  noStroke();

  for (let i = 0; i < shownDots; i++)
  {
    circle(startX + i * spacing, y, markerSize);
  }

  if (this.clickCount > maxDots)
  {
    textAlign(LEFT, CENTER);
    textSize(10);
    fill(255);
    text("+" + (this.clickCount - maxDots), startX + shownDots * spacing + 2, y);
  }
}
  
  clicked(mouse_x, mouse_y)
  {
    return dist(this.x, this.y, mouse_x, mouse_y) < this.width / 2;
  }
  
  isFirstInGroup()
  {
    let first = this.label[0];
    let prev = this.id > 0 ? targets[this.id - 1] : null;
    return !prev || prev.label[0] !== first;
  }
  
  isLastInGroup()
  {
    let first = this.label[0];
    let next = this.id < targets.length - 1 ? targets[this.id + 1] : null;
    return !next || next.label[0] !== first;
  }

  getGroupIndex()
  {
    let groupNumber = 0;

    for (let i = 1; i <= this.id && i < targets.length; i++)
    {
      if (targets[i].label[0] !== targets[i - 1].label[0])
      {
        groupNumber++;
      }
    }

    return groupNumber;
  }
  
  drawCircleBase()
  {
    fill(35);
    noStroke();
    circle(this.x, this.y, this.width);

    if (this.isFirstInGroup())
    {
      let c = this.getGroupColour();
      noFill();
      stroke(c.r, c.g, c.b);
      strokeWeight(6);
      circle(this.x, this.y, this.width + 8);
      noStroke();
    }
  }
  
getGroupColour()
{
  const letterColours = {
    A: [0, 80, 45],
    B: [15, 80, 45],
    C: [30, 80, 45],
    D: [45, 80, 45],
    E: [60, 80, 35],
    F: [90, 70, 35],
    G: [120, 70, 35],
    H: [150, 70, 35],
    I: [180, 70, 40],
    J: [200, 70, 40],
    K: [220, 70, 40],
    L: [240, 70, 45],
    M: [260, 70, 45],
    N: [280, 70, 45],
    O: [300, 70, 45],
    P: [320, 70, 45],
    Q: [340, 70, 45],
    R: [10, 60, 35],
    S: [35, 60, 35],
    T: [55, 60, 35],
    U: [85, 60, 35],
    V: [110, 60, 35],
    W: [170, 60, 35],
    X: [210, 60, 35],
    Y: [250, 60, 35],
    Z: [290, 60, 35]
  };

  let letter = this.label[0].toUpperCase();
  let [h, s, l] = letterColours[letter] || [0, 0, 35];

  colorMode(HSL);
  let c = color(h, s, l);
  colorMode(RGB);

  return {
    r: red(c),
    g: green(c),
    b: blue(c)
  };
}

  drawTopArc()
  {
    let colour = this.getGroupColour();

    noFill();
    stroke(colour.r, colour.g, colour.b);
    strokeWeight(8);

    // small arc on top of circle
    arc(this.x, this.y, this.width - 6, this.width - 6, PI + QUARTER_PI, TWO_PI - QUARTER_PI);

    noStroke();
  }

  drawGroupMarker()
  {
    noFill();
    stroke(255);
    strokeWeight(3);

    if (this.isFirstInGroup()) {
      arc(this.x, this.y, this.width + 18, this.width + 18, HALF_PI, 3 * HALF_PI);
    }

    if (this.isLastInGroup()) {
      arc(this.x, this.y, this.width + 18, this.width + 18, -HALF_PI, HALF_PI);
    }

    noStroke();
  }
  
  getLabelLines()
  {
    let words = this.label.trim().split(/\s+/);

    if (words.length <= 1) return [this.label];
    if (words.length === 2) return [words[0], words[1]];

    return [words[0], words.slice(1).join(" ")];
  }

drawLabel()
{
  
  let scaledFactor = 1 + (sizeFactor - 1) * 0.5;

  let words = this.label.trim().split(/\s+/);

  let bigFirst = this.isFirstInGroup();
  let firstSize = bigFirst ? 40*scaledFactor : 26*scaledFactor;
  let restSize = 14*scaledFactor;
  let gap = 4;

  fill(240);
  stroke(0);           // outline color (black)
  strokeWeight(2);     // thickness of outline
  textFont("Arial");
  textAlign(LEFT, BASELINE);

  let firstChar = words[0][0];
  let restOfFirst = words[0].slice(1);

  // measure first char
  textSize(firstSize);
  let firstW = textWidth(firstChar);

  // measure rest of first word
  textSize(restSize);
  let restFirstW = textWidth(restOfFirst);

  let secondLine = null;
  if (words.length > 1)
    secondLine = words.slice(1).join(" ");

  let secondW = secondLine ? textWidth(secondLine) : 0;

  let totalW = max(firstW + restFirstW, secondW);
  let startX = this.x - totalW / 2;

  // vertical positioning
  let line1Y = this.y;
  let line2Y = this.y + 14;

  if (!secondLine) line1Y = this.y + 5;
  else line1Y = this.y - 2;

  // draw first char
  textSize(firstSize);
  text(firstChar, startX, line1Y);

  // draw rest of first word
  textSize(restSize);
  text(restOfFirst, startX + firstW, line1Y);

  // draw second line if exists
  if (secondLine)
  {
    text(secondLine, this.x - secondW / 2, line2Y);
  }
}
  
  draw(index)
  {
    // coloured top arc for the group

    // optional white boundary markers for start/end of group
    // this.drawGroupMarker();
    this.drawCircleBase();
    this.drawLabel();
    this.drawClickMarkers();

  }
}