function jsonResponse(payload, callback) {
  if (callback) {
    var callbackName = String(callback).replace(/[^a-zA-Z0-9_$.]/g, "");
    var jsonp = callbackName + "(" + JSON.stringify(payload) + ");";
    return ContentService
      .createTextOutput(jsonp)
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }

  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSelectedProblemStatements(selectedSheet) {
  var selectedValues = selectedSheet.getDataRange().getValues();
  var selectedSet = {};

  for (var i = 1; i < selectedValues.length; i++) {
    var statement = String(selectedValues[i][2] || "").trim();
    if (statement) {
      selectedSet[statement] = true;
    }
  }

  return selectedSet;
}

function normalizeTeamName(teamName) {
  return String(teamName || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function isTeamAlreadyRegistered(selectedSheet, teamName) {
  var normalizedInput = normalizeTeamName(teamName);
  if (!normalizedInput) {
    return false;
  }

  var selectedValues = selectedSheet.getDataRange().getValues();
  for (var i = 1; i < selectedValues.length; i++) {
    var existingTeam = normalizeTeamName(selectedValues[i][1]);
    if (existingTeam && existingTeam === normalizedInput) {
      return true;
    }
  }

  return false;
}

function getAvailableProblems() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var problemSheet = ss.getSheetByName("ProblemStatements");
  var selectedSheet = ss.getSheetByName("SelectedProblems");

  if (!problemSheet || !selectedSheet) {
    return { success: false, message: "Required sheets are missing." };
  }

  var values = problemSheet.getDataRange().getValues();
  if (values.length < 2) {
    return { success: true, problems: [] };
  }

  var selectedSet = getSelectedProblemStatements(selectedSheet);
  var rows = values.slice(1);

  var problems = rows
    .map(function (row) {
      return {
        psId: String(row[0] || "").trim(),
        problemStatement: String(row[1] || "").trim(),
        description: String(row[2] || "").trim()
      };
    })
    .filter(function (problem) {
      return problem.psId && problem.problemStatement && !selectedSet[problem.problemStatement];
    });

  return { success: true, problems: problems };
}

function handleSelection(input, callback) {
  var teamName = String(input.teamName || "").trim();
  var psId = String(input.psId || "").trim();
  var problemStatement = String(input.problemStatement || "").trim();

  if (!teamName || !psId || !problemStatement) {
    return jsonResponse({ success: false, message: "Team name, PS ID, and problem statement are required." }, callback);
  }

  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var problemSheet = ss.getSheetByName("ProblemStatements");
    var selectedSheet = ss.getSheetByName("SelectedProblems");

    if (!problemSheet || !selectedSheet) {
      return jsonResponse({ success: false, message: "Required sheets are missing." }, callback);
    }

    var problemValues = problemSheet.getDataRange().getValues();
    if (problemValues.length < 2) {
      return jsonResponse({ success: false, message: "No problem statements found." }, callback);
    }

    var matchedProblem = null;
    for (var i = 1; i < problemValues.length; i++) {
      var rowPsId = String(problemValues[i][0] || "").trim();
      var rowProblemStatement = String(problemValues[i][1] || "").trim();
      if (rowPsId === psId && rowProblemStatement === problemStatement) {
        matchedProblem = {
          psId: rowPsId,
          problemStatement: rowProblemStatement
        };
        break;
      }
    }

    if (!matchedProblem) {
      return jsonResponse({ success: false, message: "Problem statement not found." }, callback);
    }

    var selectedSet = getSelectedProblemStatements(selectedSheet);
    if (selectedSet[problemStatement]) {
      return jsonResponse({ success: false, message: "This problem has already been selected." }, callback);
    }

    if (isTeamAlreadyRegistered(selectedSheet, teamName)) {
      return jsonResponse({ success: false, message: "This team has already selected a problem statement." }, callback);
    }

    selectedSheet.appendRow([
      new Date(),
      teamName,
      problemStatement
    ]);

    return jsonResponse({
      success: true,
      message: "Problem selected successfully.",
      selected: {
        teamName: teamName,
        psId: matchedProblem.psId,
        problemStatement: matchedProblem.problemStatement
      }
    }, callback);
  } catch (error) {
    return jsonResponse({ success: false, message: error.message }, callback);
  }
}

function doGet(e) {
  try {
    var callback = e && e.parameter ? e.parameter.callback : null;
    var action = e && e.parameter ? String(e.parameter.action || "list").toLowerCase() : "list";

    if (action === "select") {
      return handleSelection(e.parameter || {}, callback);
    }

    var result = getAvailableProblems();
    return jsonResponse(result, callback);
  } catch (error) {
    return jsonResponse({ success: false, message: error.message });
  }
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents || "{}");
    return handleSelection(body, null);
  } catch (error) {
    return jsonResponse({ success: false, message: error.message });
  }
}
