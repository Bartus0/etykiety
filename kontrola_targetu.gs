function onEdit(e) {
  if (!e) return;
  var range = e.range;
  var sheet = range.getSheet();
  var sheetName = sheet.getName();
  
  // Reagujemy na zakładce "Nowy_Miesiac"
  if (sheetName !== "Nowy_Miesiac") return;
  
  var row = range.getRow();
  var col = range.getColumn();
  
  // Pilnujemy czystych liczb całkowitych przy wyborze Miesiąca (C5) i Roku (C6)
  if (col === 3 && (row === 5 || row === 6)) {
    var val = parseInt(range.getValue(), 10);
    if (val && !isNaN(val)) {
      range.setValue(val).setNumberFormat("0");
    }
    return;
  }
  
  // Gdy użytkownik wpisze "TAK" (lub "T", "1") w zieloną komórkę C10 na karcie "Nowy_Miesiac":
  if (col === 3 && row === 10) {
    var txt = String(range.getValue()).trim().toUpperCase();
    if (txt === "TAK" || txt === "T" || txt === "1") {
      range.clearContent();
      utworzNowyMiesiacNaPrzodzie(sheet, e.source);
    }
  }
}

function utworzNowyMiesiacNaPrzodzie(creatorSheet, ss) {
  var month = parseInt(creatorSheet.getRange("C5").getValue(), 10);
  var year = parseInt(creatorSheet.getRange("C6").getValue(), 10);
  if (!month || !year || month < 1 || month > 12) return;
  
  var monthNames = ["Styczeń","Luty","Marzec","Kwiecień","Maj","Czerwiec","Lipiec","Sierpień","Wrzesień","Październik","Listopad","Grudzień"];
  var mm = (month < 10 ? "0" + month : "" + month);
  var targetName = year + "-" + mm + " (" + monthNames[month - 1] + ")";
  
  var existing = ss.getSheetByName(targetName);
  if (existing) {
    // Jeśli ten miesiąc już istnieje, przesuwamy go na sam przód (pozycja 1) lub od razu otwieramy
    ss.setActiveSheet(existing);
    ss.moveActiveSheet(1);
    return;
  }
  
  // Pobieramy czysty szablon miesiąca (lub pierwszą kartę miesiąca)
  var tpl = ss.getSheetByName("Szablon_Miesiaca");
  if (!tpl) {
    var allSheets = ss.getSheets();
    for (var i = 0; i < allSheets.length; i++) {
      if (/^\d{4}-\d{2}/.test(allSheets[i].getName())) {
        tpl = allSheets[i];
        break;
      }
    }
  }
  if (!tpl) return;
  
  // Kopiujemy szablon — żaden istniejący arkusz miesiąca NIE JEST ruszany ani zmieniany!
  var newSheet = tpl.copyTo(ss);
  newSheet.showSheet();
  newSheet.setName(targetName);
  
  // Ustawiamy wybrany miesiąc i rok na nowym arkuszu
  newSheet.getRange("C2").setValue(month).setNumberFormat("0");
  newSheet.getRange("C3").setValue(year).setNumberFormat("0");
  
  // Czyścimy pola dzienne Target i Utarg
  newSheet.getRange("D8:R9").clearContent();
  newSheet.getRange("D13:S14").clearContent();
  
  SpreadsheetApp.flush();
  colorDayHeaders(newSheet, ss);
  
  // PRZESUWAMY NOWO UTWORZONY ARKUSZ NA SAM PRZÓD (POZYCJA NR 1 NA LIŚCIE ZAKŁADEK!)
  ss.setActiveSheet(newSheet);
  ss.moveActiveSheet(1);
}

function colorDayHeaders(sheet, ss) {
  var holSheet = ss.getSheetByName("Swieta");
  var holValues = holSheet ? holSheet.getRange("A2:A60").getDisplayValues() : [];
  var holMap = {};
  for (var i = 0; i < holValues.length; i++) {
    if (holValues[i][0]) holMap[holValues[i][0]] = true;
  }
  
  var rowsToColor = [[7, 15], [12, 16]];
  for (var rIdx = 0; rIdx < rowsToColor.length; rIdx++) {
    var r = rowsToColor[rIdx][0];
    var numCols = rowsToColor[rIdx][1];
    var dates = sheet.getRange(r, 4, 1, numCols).getValues()[0];
    var bgColors = [[]];
    var fontColors = [[]];
    
    for (var c = 0; c < numCols; c++) {
      var d = dates[c];
      if (d instanceof Date && !isNaN(d)) {
        var yyyy = d.getFullYear();
        var mm = ("0" + (d.getMonth() + 1)).slice(-2);
        var dd = ("0" + d.getDate()).slice(-2);
        var key = yyyy + "-" + mm + "-" + dd;
        var dow = d.getDay();
        if (dow === 0 || holMap[key]) {
          bgColors[0].push("#FECACA");
          fontColors[0].push("#B91C1C");
        } else if (dow === 6) {
          bgColors[0].push("#DBEAFE");
          fontColors[0].push("#1D4ED8");
        } else {
          bgColors[0].push("#E2E8F0");
          fontColors[0].push("#1E293B");
        }
      } else {
        bgColors[0].push("#E2E8F0");
        fontColors[0].push("#1E293B");
      }
    }
    sheet.getRange(r, 4, 1, numCols).setBackgrounds(bgColors).setFontColors(fontColors);
  }
}