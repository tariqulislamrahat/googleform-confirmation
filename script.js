```javascript
/**
 * This is a template Google Apps Script for handling Google Form submissions linked to a Google Sheet.
 * It generates unique IDs based on presentation types, saves them to the sheet, and sends confirmation emails.
 * 
 * To use this template:
 * 1. Create a Google Form and link it to a Google Sheet.
 * 2. Copy this script into the Script Editor of the Google Sheet (Extensions > Apps Script).
 * 3. Customize the CONFIG section below with your event details.
 * 4. Run the installTrigger() function manually once to set up the form submit trigger.
 * 5. Ensure your Google account has permission to send emails via GmailApp.
 * 
 * Privacy notes:
 * - All real names, contacts, and specific emails have been replaced with placeholders.
 * - Replace placeholders (e.g., [Your Event Name], [your-email@example.com]) with your actual details.
 * 
 * Assumptions:
 * - Form fields include: "Email Address (Team Leader)", "Presentation Type", "Team Name".
 * - Presentation types are strictly "Project Prototype" or "Poster Design" (configurable).
 * - IDs are generated in the format: [BASE_PREFIX]-[SUFFIX]-[6-digit number], e.g., EVENT2025-PP-000001.
 */

// --- CONFIG: Customize these variables for your event ---
var CONFIG = {
  EVENT_NAME: "[Your Event Name]",  // e.g., "THE IDEAS CHALLENGE 2025"
  ORGANIZER_NAME: "[Your Organizer Name]",  // e.g., "Your Club or Organization"
  BASE_PREFIX: "EVENT2025-",  // Prefix for all IDs, e.g., "ASCIDEA2025-"
  SUFFIX_PP: "PP-",  // Suffix for "Project Prototype"
  SUFFIX_PD: "PD-",  // Suffix for "Poster Design"
  SUBMISSION_DEADLINE: "October 15, 2025",  // Event submission deadline
  EVENT_DATE: "November 1, 2025",  // Main event date
  TIME_ZONE: "Asia/Dhaka",  // Time zone for timestamps, e.g., "America/New_York"
  SENDER_EMAIL: "[your-sender-email@example.com]",  // Email to send from (must be a valid Gmail alias or your account)
  SENDER_NAME: "[Your Sender Name]",  // Name to appear as sender
  FACEBOOK_PAGE_URL: "https://example.com/facebook-page",  // Link to your social media page
  EVENT_RSVP_URL: "https://example.com/rsvp-link",  // Link for RSVP or 'Going' button
  CONTACT_INFO: "Contact Person 1: [phone-number-1]\nContact Person 2: [phone-number-2]",  // Replace with anonymized or placeholder contacts
};
// --- END CONFIG ---

/**
 * Triggered when a form is submitted.
 * @param {Object} e The event object containing form response data.
 */
function onFormSubmit(e) {
  try {
    var sheet = e.source.getActiveSheet();
    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];

    // --- Find Columns More Robustly ---
    // Using findIndex with trim and strict comparison to match headers exactly as they appear
    // This handles potential extra spaces in header names from the form.
    var emailColIndex = headers.findIndex(header => header.trim() === "Email Address (Team Leader)");
    var presentationTypeColIndex = headers.findIndex(header => header.trim() === "Presentation Type");
    var teamNameColIndex = headers.findIndex(header => header.trim() === "Team Name");
    var generatedIDColIndex = headers.findIndex(header => header.trim() === "Generated ID");

    // Convert 0-based index to 1-based column number for getRange
    var emailCol = emailColIndex + 1;
    var presentationTypeCol = presentationTypeColIndex + 1;
    var teamNameCol = teamNameColIndex + 1;
    var idCol = generatedIDColIndex + 1;

    // If Generated ID column doesn't exist, create it
    // This ensures the sheet has a column for storing generated IDs if it's missing.
    if (idCol === 0) {
      idCol = sheet.getLastColumn() + 1; // Add column at the end
      sheet.getRange(1, idCol).setValue("Generated ID");
    }

    // Get the data for the current submission (row where the form was submitted)
    var row = e.range.getRow();
    var presentationType = sheet.getRange(row, presentationTypeCol).getValue().toString().trim(); // Ensure it's a string and trimmed
    var teamName = teamNameCol > 0 ? sheet.getRange(row, teamNameCol).getValue().toString().trim() : "Team";

    // --- Validate Presentation Type ---
    // Only allow specific types to prevent invalid submissions.
    if (presentationType !== "Project Prototype" && presentationType !== "Poster Design") {
       Logger.log("Invalid presentation type submitted for row " + row + ": " + presentationType);
       // Optionally, you could send an error email or mark the row
       return; // Stop processing if type is invalid
    }

    // Generate the unique ID based on presentation type
    var uniqueID = generateUniqueID(presentationType, row, idCol, sheet);

    // Save the ID in the sheet
    sheet.getRange(row, idCol).setValue(uniqueID);

    // Send the confirmation email if email is provided
    var email = (emailCol > 0) ? sheet.getRange(row, emailCol).getValue().toString().trim() : "";
    if (email && email.includes("@")) { // Basic email validation
      sendConfirmationEmail(email, teamName, uniqueID, presentationType);
    } else {
       Logger.log("No valid email address found for row " + row + ". Email value: " + email);
    }

  } catch (error) {
    Logger.log("Error in onFormSubmit for row " + (e.range ? e.range.getRow() : 'unknown') + ": " + error.toString());
    // Consider sending an admin notification email about the error
  }
}

/**
 * Generates a unique ID based on the presentation type and existing IDs.
 * @param {string} presentationType The type of presentation ("Project Prototype" or "Poster Design").
 * @param {number} currentRow The row number of the current submission.
 * @param {number} idColumn The column number where IDs are stored.
 * @param {Sheet} sheet The active spreadsheet sheet.
 * @return {string} The generated unique ID.
 */
function generateUniqueID(presentationType, currentRow, idColumn, sheet) {
  var basePrefix = CONFIG.BASE_PREFIX;
  var suffix = "";

  // Determine suffix based on presentation type
  // This allows categorizing IDs by type (e.g., PP for Prototype, PD for Poster).
  if (presentationType === "Poster Design") {
    suffix = CONFIG.SUFFIX_PD;
  } else if (presentationType === "Project Prototype") {
    suffix = CONFIG.SUFFIX_PP;
  } else {
    Logger.log("Unexpected presentation type in generateUniqueID: " + presentationType);
    // Default or error handling: Generate a unique error ID with timestamp.
    return "ERROR-ID-" + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd-HHmmss");
  }

  var fullPrefix = basePrefix + suffix;
  var maxNum = 0;

  // Find the maximum number from previous rows for this specific type (PP- or PD-)
  // Start checking from row 2, assuming row 1 is headers
  if (currentRow > 2) {
    try {
      // Get all values in the ID column from row 2 up to the row just submitted
      var prevValues = sheet.getRange(2, idColumn, currentRow - 2, 1).getValues();
      for (var i = 0; i < prevValues.length; i++) {
        var idValue = prevValues[i][0]; // Get the value from the 2D array
        // Check if the cell has content and is a string
        if (idValue && typeof idValue === 'string') {
           var id = idValue.toString().trim(); // Ensure it's a trimmed string
           // Check if the ID starts with our specific prefix for this type
           if (id.startsWith(fullPrefix)) {
             // Extract the numeric part after the prefix (e.g., from "EVENT2025-PP-000001", get "000001")
             var numPart = id.substring(fullPrefix.length);
             var num = parseInt(numPart, 10);
             // Check if parsing was successful and if the number is greater than the current max
             if (!isNaN(num) && num > maxNum) {
               maxNum = num;
             }
           }
        }
      }
    } catch (e) {
      Logger.log("Error reading previous IDs for prefix " + fullPrefix + ": " + e.toString());
      // If there's an error reading previous data, start from 1
      maxNum = 0;
    }
  }

  // Increment the max number found to get the new number for this ID
  var newNumber = maxNum + 1;
  // Format the new number with leading zeros (e.g., 1 becomes "000001") and append it to the prefix
  return fullPrefix + Utilities.formatString("%06d", newNumber);
}

/**
 * Sends a confirmation email to the team leader.
 * @param {string} email The email address of the team leader.
 * @param {string} teamName The name of the team.
 * @param {string} uniqueID The generated unique ID for the team.
 * @param {string} presentationType The type of presentation.
 */
function sendConfirmationEmail(email, teamName, uniqueID, presentationType) {
  var emailSubject = "Registration Confirmed - " + CONFIG.EVENT_NAME + " | Participation ID: " + uniqueID;
  var currentTime = new Date().toLocaleString("en-GB", { timeZone: CONFIG.TIME_ZONE }); // Format for your time zone

  // Determine what to bring based on presentation type
  // This customizes instructions per category.
  var bringItem = "";
  if (presentationType === "Poster Design") {
    bringItem = "your physical poster (printed and ready for display)";
  } else if (presentationType === "Project Prototype") {
    bringItem = "your project prototype (fully functional and ready for demonstration)";
  }

  var emailBody = "Dear Team " + (teamName || "[Team Name]") + ",\n" +
    "Congratulations! We are excited to confirm your successful registration for " + CONFIG.EVENT_NAME + ", organized by " + CONFIG.ORGANIZER_NAME + ".\n\n" +

    "REGISTRATION CONFIRMED ✓\n\n" +
    "Participation ID: " + uniqueID + "\n" +
    "Team Name: " + (teamName || "[Team Name]") + "\n" +
    "Category: " + presentationType + "\n" +
    "Registration Time: " + currentTime + "\n\n" +

    "IMPORTANT DATES & DEADLINES:\n" +
    "• Submission Deadline: " + CONFIG.SUBMISSION_DEADLINE + "\n" +
    "• Event Date: " + CONFIG.EVENT_DATE + "\n\n" +

    "Important: Please save your Participation ID - you'll need it for all event communications and check-in.\n\n" +

    "Before the Event:\n" +
    "• Keep this confirmation email for your records\n" +
    "• Follow our Facebook page for updates: " + CONFIG.FACEBOOK_PAGE_URL + "\n" +
    "• Make sure to click the 'Going' button: " + CONFIG.EVENT_RSVP_URL + "\n" +
    "• Prepare your presentation according to category guidelines\n" +
    "• Complete your submission before the " + CONFIG.SUBMISSION_DEADLINE + " deadline\n\n" +

    "On Event Day:\n" +
    "• Bring a printed copy of this confirmation\n" +
    "• Bring " + bringItem + "\n" +
    "• Arrive 30 minutes early for check-in\n" +
    "• Present your Participation ID at registration\n" +
    "• Be prepared to present/demonstrate your work\n\n" +

    "For Further Inquiries:\n" +
    CONFIG.CONTACT_INFO + "\n\n" +

    "We're thrilled to have your team participate in " + CONFIG.EVENT_NAME + ". Your innovative solutions will contribute to positive change in our community and beyond. Don't forget to bring your " + (presentationType === "Poster Design" ? "poster" : "prototype") + " on event day!\n\n" +

    "Best regards,\n" +
    CONFIG.EVENT_NAME + " Team\n" +
    CONFIG.ORGANIZER_NAME;

  try {
    // Send the email using GmailApp with custom 'from' and 'name' fields.
    GmailApp.sendEmail(email, emailSubject, emailBody, {
      from: CONFIG.SENDER_EMAIL,
      name: CONFIG.SENDER_NAME
    });
    Logger.log("Confirmation email sent successfully to: " + email + " (ID: " + uniqueID + ")");
  } catch (error) {
    Logger.log("Failed to send confirmation email to: " + email + ". Error: " + error.toString());
    // Consider retrying or notifying an admin
  }
}

/**
 * Installs the form submit trigger for the active spreadsheet.
 * Run this function once manually to set up the trigger.
 */
function installTrigger() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  // Delete existing triggers for this function to avoid duplicates
  // This prevents multiple triggers from firing and causing duplicate actions.
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getTriggerSource() == ScriptApp.TriggerSource.SPREADSHEETS &&
        triggers[i].getTriggerSourceId() == ss.getId() &&
        triggers[i].getEventType() == ScriptApp.EventType.ON_FORM_SUBMIT &&
        triggers[i].getHandlerFunction() == "onFormSubmit") {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  // Create the new trigger
  ScriptApp.newTrigger("onFormSubmit")
    .forSpreadsheet(ss)
    .onFormSubmit()
    .create();
  Logger.log("Form submit trigger installed for spreadsheet: " + ss.getName());
}
```