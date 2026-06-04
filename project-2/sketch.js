// p5.js reference: https://p5js.org/reference/

// Database
const GROUP_NUMBER        = 60;
const RECORD_TO_FIREBASE  = false;

// Pixel density and setup variables (DO NOT CHANGE!)
let PPI, PPCM;
const NUM_OF_TRIALS       = 12;     // The numbers of trials (i.e., target selections) to be completed
let continue_button;
let legendas;                       // The item list from the "legendas" CSV

// Metrics (DO NOT CHANGE!)
let testStartTime, testEndTime;     // time between the start and end of one attempt (8 trials)
let hits 			      = 0;      // number of successful selections
let misses 			      = 0;      // number of missed selections (used to calculate accuracy)
let database;                       // Firebase DB  

// Study control parameters (DO NOT CHANGE!)
let draw_targets          = false;  // used to control what to show in draw()
let trials;                         // contains the order of targets that activate in the test
let current_trial         = 0;      // the current trial number (indexes into trials array above)
let attempt               = 0;      // users complete each test twice to account for practice (attemps 0 and 1)

// Target list and layout variables
let targets               = [];
const GRID_ROWS           = 8;      // We divide our 80 targets in a 8x10 grid
const GRID_COLUMNS        = 10;     // We divide our 80 targets in a 8x10 grid

// Sorted list of targets
let sorted_legendas = [];
const groupCnt = {};

let sizeFactor;

// Ensures important data is loaded before the program starts
function preload()
{
  // id,name,...
  const preamble = GROUP_NUMBER < 10 ? 'legendas/G_0' : 'legendas/G_';
  legendas = loadTable(preamble+GROUP_NUMBER+'.csv', 'csv', 'header');
}

// Runs once at the start
function setup(){
  createCanvas(700, 500);    // window size in px before we go into fullScreen()
  frameRate(60);             // frame rate (DO NOT CHANGE!)
  
  randomizeTrials();         // randomize the trial order at the start of execution
  drawUserIDScreen();        // draws the user start-up screen (student ID and display size)
  
    // Obtem legendas e ordena por ordem alfabetica
    for (let i = 0; i < legendas.getRowCount(); i++)
    {
      sorted_legendas.push({
        id: i,                               // índice original da tabela
        vid: legendas.getNum(i, 0),          // id do CSV, se quiseres manter
        label: legendas.getString(i, 1)
      });
      
      let label = legendas.getString(i, 1);
        if (!groupCnt[label[0]]) {
          groupCnt[label[0]] = 0;
        }
      groupCnt[label[0]]++;
    }

    sorted_legendas.sort((a, b) => {
      let firstA = a.label[0];
      let firstB = b.label[0];
      
      if (firstA !== firstB) {
        return firstA.localeCompare(firstB);
      }

      // depois: dentro do mesmo grupo, ordenar por tamanho
      if (a.label.length !== b.label.length) {
        return a.label.length - b.label.length;
      }

      // desempate: ordem alfabética normal
      return a.label.localeCompare(b.label);
    });
    }

function draw()
{
  if (draw_targets && attempt < 2)
  {     
    background("#E8E5DA");
    
    const headerH = 64;

    // header background
    noStroke();
    fill("#E8E5DA");
    rect(0, 0, width, headerH);

    // trial info on the left
    textFont("Arial", 16);
    fill(0);
    textAlign(LEFT, CENTER);
    text("Trial " + (current_trial + 1) + " of " + trials.length, 20, headerH / 2);

    // target prompt in the center
    fill(color(0,0,0));
    rect(0, height - 40, width, 40);
 
    textFont("Arial", 20); 
    fill(color(255,255,255)); 

    textAlign(CENTER); 
    text(legendas.getString(trials[current_trial],1), width/2, height - 20);
    textStyle(BOLD);

    for (let i = 0; i < legendas.getRowCount(); i++) targets[i].draw();
  }
}

// Print and save results at the end of 12 trials
function printAndSavePerformance()
{
  // DO NOT CHANGE THESE! 
  let accuracy			= parseFloat(hits * 100) / parseFloat(hits + misses);
  let test_time         = (testEndTime - testStartTime) / 1000;
  let time_per_target   = nf((test_time) / parseFloat(hits + misses), 0, 3);
  let penalty           = constrain((((parseFloat(95) - (parseFloat(hits * 100) / parseFloat(hits + misses))) * 0.2)), 0, 100);
  let target_w_penalty	= nf(((test_time) / parseFloat(hits + misses) + penalty), 0, 3);
  let timestamp         = day() + "/" + month() + "/" + year() + "  " + hour() + ":" + minute() + ":" + second();
  
  textFont("Arial", 18);
  background(color(0,0,0));   // clears screen
  fill(color(255,255,255));   // set text fill color to white
  textAlign(LEFT);
  text(timestamp, 10, 20);    // display time on screen (top-left corner)
  
  textAlign(CENTER);
  text("Attempt " + (attempt + 1) + " out of 2 completed!", width/2, 60); 
  text("Hits: " + hits, width/2, 100);
  text("Misses: " + misses, width/2, 120);
  text("Accuracy: " + accuracy + "%", width/2, 140);
  text("Total time taken: " + test_time + "s", width/2, 160);
  text("Average time per target: " + time_per_target + "s", width/2, 180);
  text("Average time for each target (+ penalty): " + target_w_penalty + "s", width/2, 220);

  // Saves results (DO NOT CHANGE!)
  let attempt_data = 
  {
        project_from:       GROUP_NUMBER,
        assessed_by:        student_ID,
        test_completed_by:  timestamp,
        attempt:            attempt,
        hits:               hits,
        misses:             misses,
        accuracy:           accuracy,
        attempt_duration:   test_time,
        time_per_target:    time_per_target,
        target_w_penalty:   target_w_penalty,
  }
  
  // Sends data to DB (DO NOT CHANGE!)
  if (RECORD_TO_FIREBASE)
  {
    // Access the Firebase DB
    if (attempt === 0)
    {
      firebase.initializeApp(firebaseConfig);
      database = firebase.database();
    }
    
    // Adds user performance results
    let db_ref = database.ref('G' + GROUP_NUMBER);
    
    db_ref.push(attempt_data)
    .then(() => {print("user data uploaded to Firebase");})
    .catch((error) => {print("upload failed:", error);})
    .finally(() => {
        if (attempt === 2)
        {
          // Close the Firebase connection
          database.goOffline();
          print("Firebase connection closed");
        }});
  }
}

// Mouse button was pressed - lets test to see if hit was in the correct target
function mousePressed() 
{
  // Only look for mouse releases during the actual test
  // (i.e., during target selections)
  if (draw_targets)
  {
    for (var i = 0; i < legendas.getRowCount(); i++)
    {
      // Check if the user clicked over one of the targets
      if (targets[i].clicked(mouseX, mouseY)) 
      {                
        // Checks if it was the correct target
        targets[i].wasClicked();
        if (targets[i].vid === trials[current_trial]) hits++;
        else misses++;
        
        current_trial++;              // Move on to the next trial/target
        break;
      }
    }
    
    // Check if the user has completed all trials
    if (current_trial === NUM_OF_TRIALS)
    {
      testEndTime = millis();
      draw_targets = false;          // Stop showing targets and the user performance results
      printAndSavePerformance();     // Print the user's results on-screen and send these to the DB
      attempt++;                      
      
      // If there's an attempt to go create a button to start this
      
      for (let t of targets){
          t.clickCount = 0;
        }
      
      if (attempt < 2)
      {
        continue_button = createButton('START 2ND ATTEMPT');
        continue_button.mouseReleased(continueTest);
        continue_button.position(width/2 - continue_button.size().width/2, height/2 - continue_button.size().height/2);
      }
    }
    // Check if this was the first selection in an attempt
    else if (current_trial === 1) testStartTime = millis(); 
  }
}

// Evoked after the user starts its second (and last) attempt
function continueTest()
{
  // Re-randomize the trial order
  randomizeTrials();
  
  // Resets performance variables
  hits = 0;
  misses = 0;
  
  current_trial = 0;
  continue_button.remove();
  
  // Shows the targets again
  draw_targets = true; 
}

// Creates and positions the UI targets
function createTargets(target_size, horizontal_gap, vertical_gap)
{
  targets = [];

  const leftMargin   = 30;
  const rightMargin  = 30;
  const topMargin    = 70;
  const bottomMargin = 30;

  const intraGapX = horizontal_gap/200;
  const intraGapY = vertical_gap/100;

  const stepX = (target_size + intraGapX)*0.97;
  const stepY = (target_size + intraGapY)*0.98;

  const groupGapX = stepX * 0.3;
  const groupGapY = stepY * 1.5;

  const maxInternalCols = 3;

  let cursorX = leftMargin + target_size / 2;
  let cursorY = topMargin + target_size / 2;
  let currentRowHeight = 0;

  // last valid row position
  let lastRowY = cursorY;

  // once true, we stop creating new rows and keep going horizontally
  let spillToLastRow = false;

  let i = 0;

  while (i < sorted_legendas.length)
  {
    const groupStart = i;
    const currentGroup = sorted_legendas[i].label[0];
    const groupItems = [];

    while (i < sorted_legendas.length && sorted_legendas[i].label[0] === currentGroup)
    {
      groupItems.push(sorted_legendas[i]);
      i++;
    }

    // choose internal layout
    let bestCols = 1;
    let bestRows = groupItems.length;

    for (let cols = 1; cols <= min(maxInternalCols, groupItems.length); cols++)
    {
      let rows = ceil(groupItems.length / cols);

      if (rows <= 4 || cols === min(maxInternalCols, groupItems.length))
      {
        bestCols = cols;
        bestRows = rows;
        break;
      }
    }

    const blockCols = bestCols;
    const blockRows = bestRows;

    const blockWidth  = (blockCols - 1) * stepX + target_size;
    const blockHeight = (blockRows - 1) * stepY + target_size;

    // normal horizontal wrap
    if (
      !spillToLastRow &&
      cursorX + blockWidth / 2 > width - rightMargin &&
      cursorX > leftMargin + target_size / 2
    )
    {
      const nextRowY = cursorY + currentRowHeight + groupGapY;

      // if next row would go beyond screen, freeze on current/last valid row
      if (nextRowY + blockHeight / 2 > height - bottomMargin)
      {
        spillToLastRow = true;
        cursorY = lastRowY;
      }
      else
      {
        cursorX = leftMargin + target_size / 2;
        cursorY = nextRowY;
        lastRowY = cursorY;
        currentRowHeight = 0;
      }
    }

    // place items
    for (let j = 0; j < groupItems.length; j++)
    {
      const localCol = floor(j / blockRows);
      const localRow = j % blockRows;

      const x = cursorX + localCol * stepX;
      const y = cursorY + localRow * stepY;

      const item = groupItems[j];

      targets.push(
        new Target(x, y, target_size, item.label, groupStart + j, item.id)
      );
    }

    cursorX += blockWidth + groupGapX;
    currentRowHeight = max(currentRowHeight, blockHeight);
  }
}

function getSizeFactor(diagonalInches)
{
  // reference screen (your dev monitor)
  const ref = 27;

  // linear scaling relative to 27"
  return diagonalInches / ref;
}

// Is invoked when the canvas is resized (e.g., when we go fullscreen)
function windowResized() 
{
  if (fullscreen())
  {
    resizeCanvas(windowWidth, windowHeight);
    
    // DO NOT CHANGE THESE
    let display = new Display({ diagonal: display_size }, window.screen);
    PPI  = display.ppi;
    PPCM = PPI / 2.54;

    // base size in cm
    const target_size_cm = 2.8;
    sizeFactor = getSizeFactor(display_size);

    // compute screen size in cm
    const screen_width  = display.width * 2.54;
    const screen_height = display.height * 2.54;

    // compute gaps in cm
    const horizontal_gap = screen_width  - target_size_cm * GRID_COLUMNS;
    const vertical_gap   = screen_height - target_size_cm * GRID_ROWS;

    // convert everything to px + apply scaling
    const target_px = target_size_cm * PPCM * sizeFactor;
    const hgap_px   = (horizontal_gap * PPCM - 80) * sizeFactor;
    const vgap_px   = (vertical_gap * PPCM - 120) * sizeFactor;

    createTargets(target_px, hgap_px, vgap_px);

    draw_targets = true;
  }
}
