# Google Apps Script Form Handler

A robust Google Apps Script template for handling Google Form submissions with automatic unique ID generation and email confirmations. Perfect for event registrations, competitions, or any form that requires organized tracking and participant communication.

## Features

- 🆔 **Unique ID Generation**: Automatically generates sequential IDs based on presentation/submission types
- 📧 **Email Confirmations**: Sends personalized confirmation emails to participants
- 🏷️ **Categorized IDs**: Different ID formats for different submission types (e.g., EVENT2025-PP-000001, EVENT2025-PD-000002)
- ⚡ **Real-time Processing**: Triggers automatically on form submission
- 🛡️ **Error Handling**: Comprehensive error logging and validation
- 🔧 **Highly Configurable**: Easy customization through CONFIG section

## Use Cases

- Event registrations with multiple categories
- Competition submissions (hackathons, design contests, etc.)
- Workshop or seminar sign-ups
- Any form requiring unique tracking IDs and confirmations

## Prerequisites

- Google Account with Gmail access
- Google Form linked to a Google Sheet
- Basic understanding of Google Apps Script (helpful but not required)

## Installation

### Step 1: Create Google Form and Sheet

1. Create a new Google Form
2. Add the following fields (exact names matter):
   - **Email Address (Team Leader)** - Email field
   - **Presentation Type** - Multiple choice with options:
     - Project Prototype
     - Poster Design
   - **Team Name** - Short answer field
   - Add any other fields you need

3. Link your form to a Google Sheet:
   - Click on "Responses" tab in your form
   - Click the Google Sheets icon
   - Create a new spreadsheet

### Step 2: Set Up the Script

1. Open your linked Google Sheet
2. Go to **Extensions > Apps Script**
3. Delete any existing code in the editor
4. Copy and paste the entire script from `google-apps-script.js`
5. Save the project (Ctrl+S or Cmd+S)

### Step 3: Configure Your Event

Edit the `CONFIG` section at the top of the script with your event details:

```javascript
var CONFIG = {
  EVENT_NAME: "Your Event Name",  // e.g., "Tech Innovation Challenge 2025"
  ORGANIZER_NAME: "Your Organization",  // e.g., "University Tech Club"
  BASE_PREFIX: "TECH2025-",  // Prefix for all IDs
  SUFFIX_PP: "PP-",  // Suffix for "Project Prototype"
  SUFFIX_PD: "PD-",  // Suffix for "Poster Design"
  SUBMISSION_DEADLINE: "December 15, 2025",
  EVENT_DATE: "January 10, 2026",
  TIME_ZONE: "America/New_York",  // Your timezone
  SENDER_EMAIL: "your-email@gmail.com",  // Must be your Gmail or alias
  SENDER_NAME: "Event Team",
  FACEBOOK_PAGE_URL: "https://facebook.com/your-page",
  EVENT_RSVP_URL: "https://your-event-link.com",
  CONTACT_INFO: "Contact: John Doe - (555) 123-4567\nContact: Jane Smith - (555) 987-6543"
};
```

### Step 4: Install the Trigger

1. In the Apps Script editor, select the `installTrigger` function from the dropdown
2. Click the "Run" button (▶️)
3. **Important**: You'll need to authorize the script:
   - Click "Review permissions"
   - Choose your Google account
   - Click "Advanced" → "Go to [Project Name] (unsafe)"
   - Click "Allow"

### Step 5: Test Your Setup

1. Submit a test form response
2. Check your Google Sheet for the generated ID
3. Verify that a confirmation email was sent
4. Check the Apps Script logs (View > Logs) for any errors

## How It Works

### ID Generation Logic

The script generates unique IDs in this format:
- **Format**: `[BASE_PREFIX][SUFFIX][6-digit-number]`
- **Example**: `TECH2025-PP-000001`, `TECH2025-PD-000002`

IDs are sequential within each category:
- Project Prototypes: TECH2025-PP-000001, TECH2025-PP-000002, etc.
- Poster Designs: TECH2025-PD-000001, TECH2025-PD-000002, etc.

### Email Confirmation

Participants receive a detailed confirmation email containing:
- Unique participation ID
- Event details and important dates
- Instructions for event day
- Contact information
- Social media links

## Customization

### Adding New Presentation Types

1. Add the new option to your Google Form
2. Update the validation in `onFormSubmit()`:
   ```javascript
   if (presentationType !== "Project Prototype" && 
       presentationType !== "Poster Design" && 
       presentationType !== "New Type") {
   ```
3. Add a new suffix in CONFIG:
   ```javascript
   SUFFIX_NT: "NT-",  // For "New Type"
   ```
4. Update the `generateUniqueID()` function to handle the new type

### Customizing Email Content

Modify the `sendConfirmationEmail()` function to change:
- Email subject line
- Email body content
- Instructions based on submission type
- Formatting and styling

### Adding Additional Form Fields

The script automatically handles additional form fields. They'll be stored in the sheet but won't affect ID generation or email sending unless you modify the code to use them.

## Troubleshooting

### Common Issues

**No emails being sent:**
- Check that `SENDER_EMAIL` in CONFIG matches your Gmail account
- Verify Gmail permissions were granted during authorization
- Check Apps Script logs for email sending errors

**IDs not generating:**
- Ensure form field names match exactly (case-sensitive)
- Check that "Generated ID" column was created in the sheet
- Review Apps Script logs for errors

**Trigger not working:**
- Re-run the `installTrigger()` function
- Check that your form is properly linked to the sheet
- Verify the trigger exists in Apps Script (Edit > Current project's triggers)

### Debugging

1. **Check Logs**: In Apps Script editor, go to View > Logs
2. **Test Manually**: Run `onFormSubmit()` with test data
3. **Verify Permissions**: Ensure all required permissions are granted

## Security and Privacy

- All sensitive information has been replaced with placeholders
- The script only accesses your Google Sheet and Gmail
- No external APIs or third-party services are used
- Participant data remains within your Google ecosystem

## Contributing

Feel free to submit issues, fork the repository, and create pull requests for any improvements.

## License

This project is open source and available under the [MIT License](LICENSE).

## Support

If you encounter issues:
1. Check the troubleshooting section above
2. Review the Apps Script logs for error messages
3. Create an issue in this repository with details about your problem
4. For direct support, contact: **tariqulislamrahat@proton.me**

---

**Note**: This script is designed for educational and organizational use. Always test thoroughly with sample data before using for live events.
