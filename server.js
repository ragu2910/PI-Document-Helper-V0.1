const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const OpenAI = require("openai");
const ExcelJS = require("exceljs");
const path = require("path");

// --------------------------------------------------
// ENV CONFIG
// --------------------------------------------------
dotenv.config();

console.log("ENDPOINT:", process.env.AZURE_OPENAI_ENDPOINT);
console.log("DEPLOYMENT:", process.env.AZURE_OPENAI_DEPLOYMENT);

// --------------------------------------------------
// EXPRESS APP SETUP
// --------------------------------------------------
const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// --------------------------------------------------
// AZURE OPENAI CLIENT
// --------------------------------------------------
const client = new OpenAI({
  apiKey: process.env.AZURE_OPENAI_KEY,
  baseURL: `${process.env.AZURE_OPENAI_ENDPOINT}openai/deployments/${process.env.AZURE_OPENAI_DEPLOYMENT}`,
  defaultQuery: {
    "api-version": process.env.AZURE_OPENAI_API_VERSION
  },
  defaultHeaders: {
    "api-key": process.env.AZURE_OPENAI_KEY,
  },
});

// --------------------------------------------------
// HELPER: CALCULATE MIN/MAX SCHEDULE DATES
// --------------------------------------------------
function calculateScheduleDates(activities) {
  const startDates = [];
  const endDates = [];

  activities.forEach((item) => {
    if (item.type === "activity") {
      if (item.startDate) startDates.push(new Date(item.startDate));
      if (item.endDate) endDates.push(new Date(item.endDate));
    }
  });

  const minStart = startDates.length
    ? new Date(Math.min(...startDates))
    : null;

  const maxEnd = endDates.length
    ? new Date(Math.max(...endDates))
    : null;

  return { minStart, maxEnd };
}

// --------------------------------------------------
// AI JSON GENERATION
// --------------------------------------------------
app.post("/generate", async (req, res) => {
  try {
    const { problem, customer, market, application, functionality } = req.body;

    if (!problem) {
      return res.status(400).json({ error: "Problem statement is required" });
    }

    const prompt = `
You are a senior Business Analyst.

Your task is to generate a structured Service Improvement definition based on the user's input AND determine the correct Big Y category using the Softtek Alignment Big Y logic.

--------------------------------
USER INPUT SECTION (PUT USER VALUES HERE)
--------------------------------
Client: ${customer}
Market: ${market}
Application: ${application}
Functionality of the Application:${functionality}
Problem/Issue/Pain Area: ${problem}
--------------------------------

Using ONLY the information provided in the USER INPUT SECTION, and applying business-analysis best practices, generate:

1. Title of the Service Improvement  
2. Business Case  
3. Problem Statement  
4. Goal Statement  
5. In Scope  
6. Out of Scope  
7. Big Y  
8. Organizational KPI  
9. Expected Benefits  
   - Qualitative Benefits (bullet points starting with "- ")  
   - Quantitative Benefits (leave this empty)  
10. Improvement Contribution  
11. Improvement Strategy  
12. Main Improvement Action
13. List of Improvements
14. StakeHolders
15. Control Plan
16. ProjectY

Your response MUST be valid JSON and MUST follow EXACTLY this structure:

{
  "title": "",
  "businessCase": "",
  "problemStatement": "",
  "goalStatement": "",
  "inScope": "",
  "outOfScope": "",
  "bigY": "",
  "organizationalKPI": "",
  "expectedBenefits": {
    "qualitativeBenefits": "",
    "quantitativeBenefits": ""
  },
  "improvementContribution": "",
  "improvementStrategy": "",
  "mainImprovementAction": "",
  "listOfImprovements": "",
  "stakeHolders": "",
"controlPlan": [
  { action: "...", frequency: "...", triggeredBy: "..." },
  { action: "...", frequency: "...", triggeredBy: "..." }
],
"projectY": "",
}

Do NOT include any additional fields, comments, explanations, or text outside of this JSON.

--------------------------------
DETAILED FIELD REQUIREMENTS
--------------------------------

1) title  
- Concise, professional, action-oriented.  
- Reflect the main improvement area and reference the Application.

2) businessCase (700 to 800 characters) 
- One line about the client/customer and their business 
- Must be between 700 and 800 characters.  
- ~70% context, importance of the application.  
- ~30% impact and justification for why to fix it now.  
- No bullet points.

3) problemStatement (700 to 800 characters)  
Include:  
- What is wrong  
- Where it occurs (Application)  
- Since when or frequency  
- Who is impacted  
- Measurable or noticeable pain (delays, errors, rework, SLA breaches, etc.)

4) goalStatement  
- Outcome‑based, measurable (“To Reduce…”, “To Improve…”, etc.)  
- Must clearly address the problem.

5) inScope  
- MUST be exactly the Application name.

6) outOfScope  
- MUST be exactly:  
  “Any other application other than ${application}”
--------------------------------
BIG Y SELECTION LOGIC  
--------------------------------
Choose EXACTLY one based on the outcome:

A) **Serving our Customers.**  
When improvement is related to:  
- Sales, Revenue, Backlog  
- Financial metrics: Utilization, GM, GP, Contribution, DSOS  
- Operational excellence: Quality, NPS/VOC, Customer engagement, Seamless operations, Process compliance  
- Any client/end‑user value

B) **Serving the People.**  
When improvement affects:  
- Innovation  
- Employee satisfaction, turnover  
- Team efficiency, collaboration  
- Internal productivity

C) **Serving our ShareHolders.**  
When improvement focuses on:  
- EBITDA  
- Organizational profitability  
- Margin improvement  
- Strategic financial impact

Return ONLY one of:  
"Serving our Customers."  
"Serving the People."  
"Serving our ShareHolders."

--------------------------------
ORGANIZATIONAL KPI
--------------------------------
Choose ONLY one:

C-SAT Score  
C-SAT Index  
Gross Margin  
Revenue  
Indirect Cost  
Gross Profit  
EBITDA  
Days Sales Outstanding  
Contract Renewal Rate  
Sales Total Contract Value  
SLA Compliance  
Productivity  
Automation  
OTD  
FTR  
Cost of Quality  
SPAN  
Utilization Rate  
Availability  
Reliability  
Velocity  
Agile Efficiency  
Defect density  
CPI  
SPI  
Process Adherence  
Quality  
Contract Compliance  
Security Compliance  
Operational Audit Compliance  
Risk Management Effectiveness  
Softtek Experience Index  
Attrition  
Leadership Development  
Succession Management  
Career Management  
Performance Management  
Talent Acquisition  
Learning and Capability Development  
Mobility  
Pipeline  
Client Wallet Share  
Innovation  
Industry Knowledge  
Sales Opportunities Win Rate  
Other

--------------------------------
EXPECTED BENEFITS
--------------------------------
qualitativeBenefits:  
- MUST be bullet points starting with "- "  
- 3–5 points describing value-driven, non-numeric benefits  
- Example style:  
  - Increased CFDI efficiency and customer satisfaction.  
  - Increased team bandwidth and service reliability.  
  - Reduction in recurring incidents.  

quantitativeBenefits:  
- Leave empty ("").

--------------------------------
IMPROVEMENT CONTRIBUTION
--------------------------------
Choose ONLY one of the following:  
- Protect (current services)  
- Grow (scope increase)  
- Add (new services)

--------------------------------
IMPROVEMENT STRATEGY
--------------------------------
Choose ONLY one:  
- Control (Ensure service stability)  
- Improve (Increase service performance)  
- Evolve (Enable incremental changes)  
- Transform (Enable radical changes)  
- Create (New services, business, solutions)

--------------------------------
MAIN IMPROVEMENT ACTION
--------------------------------
Choose ONLY one from the list:

Attrition Reduction  
AI Integration  
Automation  
Backlog Management  
Billing Data Collection Optimization  
Capability Enhancement  
Capacity Optimization  
Cost Optimization  
Customer Satisfaction  
Customer Relationship Strengthening  
Cycle Time Optimization  
Defect Reduction  
Digital Transformation  
Effective Team Management  
Effort Reduction  
Employee Engagement Enhancement  
Digitization Efforts Enhancement  
Governance Refinement  
Incident Reduction  
Innovation  
Opportunity Identification  
Penalty Prevention  
Process Deployment  
Process Definition  
Process Improvement  
Process Standardization  
Productivity Enhancement  
Revenue Generation  
Risk Mitigation  
Security Compliance Assurance  
Service Engagement Evolution  
SLA Adherence  
Strategic Talent Reallocation  
Training and Development  
Workload Optimization  
Other

--------------------------------
LIST OF IMPROVEMENTS
--------------------------------
Choose all the improvements that are applicable from the list provided in the main improvement action.
Avoid the main improvement that is already selected in the previous section main improvement action.
- MUST be bullet points starting with "- " 

--------------------------------
STAKEHOLDERS
--------------------------------
Customer Name is the stakeholders.
--------------------------------

CONTROL PLAN: 
----------------------------------
Based on information available, generate the top 3 actions to maintain the control.

Here are some standard templates that you can use for action if it is applicable. Else, you can generate on own.
It is not always mandatory to generate 5 actions everytime. If it is not relevant it is not needed.

Standard templates:
Action: Educate Team members about the change in the process and create relevant document explaining the same.
Frequency: Once
Action: Educate New team members, whenever there are any.
Frequency: As needed.
Action: Monitor the process on regular basis.
Frequency: [You can choose this wisely] like Daily, weekly, biweekly or monthly etc.,
Triggered by: Client + Team. For example: If client is BakerHughes, then triggered by will be "BakerHughes Team"
Apart from this, you can also generate your own, if you see it is fit and needed in place.
----------------------------------

--------------------------------
PROJECT Y (KEY METRIC)
--------------------------------
Select ONE key measurable metric that reflects the improvement.

Examples:
- Process Capability
- Incident Reduction
- Defect Reduction
- Cycle Time Reduction
- SLA Improvement
- Productivity Improvement
- Automation Rate
- Error Reduction
- Availability Improvement

Rules:
- Must be short (2–4 words)
- Must be metric-oriented (not action)
- Must align with the problem and goal
- Select only one that is applicable from the examples unless none of the examples are a match.


Return ONLY the JSON object as the final answer.
`;

    const completion = await client.chat.completions.create({
      model: process.env.AZURE_OPENAI_DEPLOYMENT,
      messages: [
        {
          role: "system",
          content: "You are a professional business analyst.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.7,
      response_format: { type: "json_object" },
    });

    const aiResponse = JSON.parse(
      completion.choices[0].message.content
    );

    res.json(aiResponse);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error generating response" });
  }
});

// --------------------------------------------------
// EXCEL DOWNLOAD
// --------------------------------------------------
console.log("Download Excel API hit");
app.post("/download-excel", async (req, res) => {
  try {

    const data = req.body;

    // IMPORTANT: declare before using
    const implementationData = data.implementationData || [];
    const controlPlan = data.controlPlan || [];

    const workbook = new ExcelJS.Workbook();

    // ✅ Load your EXISTING template
    //const filePath = path.join(__dirname, "public", "Service Improvement template.xlsx");
    const filePath = path.join(__dirname, "public", "Service Improvement template1.xlsx"); //trying to create the template. marked as Ragu01 for clarification.
    await workbook.xlsx.readFile(filePath);

    // 👉 Select sheet (IMPORTANT: match your template)
    const sheet = workbook.getWorksheet("Action Plan");

    //////////////////////////////////////////////////////
    // =====================================================
    // START: Dynamic Row Position Calculation (FIXED POSITION)
    // =====================================================

    const templateRows = 17; // Existing rows from 31 to 47
    const actualRows = implementationData.length;
    const extraRows = Math.max(0, actualRows - templateRows);

    const controlPlanStartRow = 55 + extraRows;
    const finalBenefitsRow = 59 + extraRows;

    //Ragu01-start
    const generateRow = 49 + extraRows;
    //Ragu01-end

    console.log("Implementation Rows:", actualRows);
    console.log("Extra Rows Added:", extraRows);
    console.log("Control Plan Starts At:", controlPlanStartRow);
    //Ragu01-start
    console.log("Generate row Starts At:", generateRow);
    //Ragu01-end
    console.log("Final Benefits Row:", finalBenefitsRow);

    // =====================================================
    // END: Dynamic Row Position Calculation
    // =====================================================

    //////////////////////////////////////////////////////
    // SCHEDULE DATE CALCULATION
    //////////////////////////////////////////////////////

    const { minStart, maxEnd } = calculateScheduleDates(implementationData);


    //////////////////////////////////////////////////////
    // ✅ MAP AI DATA → EXACT CELLS (same as Luckysheet)
    //////////////////////////////////////////////////////

    //  Account/practice/Area       //

    sheet.getCell("D5").value = 'AMS'; //hardcoded for now later, we will try to get it from Peopleinsights.
    sheet.getCell("D5").dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: ["=Catalogs!A2:A787"] // 👈 change to your actual sheet + range
    };

    // Title
    sheet.getCell("E5").value = data.title || "";

    // Business Case
    sheet.getCell("D7").value = data.businessCase || "";

    // Problem Statement
    sheet.getCell("D11").value = data.problemStatement || "";

    // Goal Statement
    sheet.getCell("D15").value = data.goalStatement || "";

    //Project Scope
    sheet.getCell("J7").value = {
      richText: [
        { text: "In Scope:\n", font: { bold: true } },   // ✅ Bold
        { text: `${data.inScope || ""}\n\n` },           // normal text
        { text: "Out of Scope:\n", font: { bold: true } }, // ✅ Bold
        { text: `${data.outOfScope || ""}` }             // normal text
      ]
    };

    //Big Y
    sheet.getCell("E8").value = data.bigY || "";
    sheet.getCell("E8").dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: ["=Catalogs!B2:B4"]
    };

    //Organizational KPI
    sheet.getCell("H8").value = data.organizationalKPI || "";
    sheet.getCell("H8").dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: ["=Catalogs!C2:C47"]
    };

    //Expected Benefits:
    //const expectedBenefits = data.expectedBenefits || {};
    sheet.getCell("J11").value = {
      richText: [
        { text: "Quantitative Benefits:\n", font: { bold: true } },   // ✅ Bold
        { text: `${data.expectedBenefits?.quantitativeBenefits || ""}\n\n` },           // normal text
        { text: "Qualitative Benefits:\n", font: { bold: true } }, // ✅ Bold
        { text: `${data.expectedBenefits?.qualitativeBenefits || ""}` }             // normal text
      ]
    };

    //StakeHolders
    sheet.getCell("L20").value = data.stakeHolders || "";

    //Improvement Contribution
    sheet.getCell("F25").value = data.improvementContribution || "";
    sheet.getCell("F25").dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: ["=Catalogs!E2:E4"]
    };
    //Improvement Strategy
    sheet.getCell("J25").value = data.improvementStrategy || "";
    sheet.getCell("J25").dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: ["=Catalogs!F2:F6"]
    }
    //Main Improvment Action
    sheet.getCell("N25").value = data.mainImprovementAction || "";
    sheet.getCell("N25").dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: ["=Catalogs!G2:G37"]
    }

    //Improvements
    sheet.getCell("D27").value = data.listOfImprovements || "";


    //////////////////////////////////////////////////////
    // DYNAMIC IMPLEMENTATION PLAN
    //////////////////////////////////////////////////////

    // Remove old template rows
    for (let i = 31; i <= 47; i++) {
      sheet.spliceRows(31, 1);
    }
    let startRow = 31;
    let currentRow = 31;

    implementationData.forEach((item, index) => {
      if (index >= 0) {
        sheet.duplicateRow(currentRow, 1, true);
        //      currentRow++;
      }
      /*
            // Insert row dynamically at current position
            //const row = sheet.insertRow(currentRow, []); */

      const activityCell = sheet.getCell(`D${currentRow}`);
      const responsibleCell = sheet.getCell(`J${currentRow}`);
      const startDateCell = sheet.getCell(`K${currentRow}`);
      const endDateCell = sheet.getCell(`M${currentRow}`);

      const bColumn = sheet.getCell(`B${currentRow}`);

      //const activityCell = row.getCell(4);   // Column D
      //const responsibleCell = row.getCell(10); // Column J
      //const startDateCell = row.getCell(11); // Column K
      //const endDateCell = row.getCell(13);   // Column M */


      // VERY IMPORTANT:
      // force merge again for this row
      //console.log("Current row:", currentRow);
      /*try {
        sheet.unMergeCells(`D${currentRow}:I${currentRow}`);
      } catch (e) {
        console.log("Exception at D column");
      }

      try {
        sheet.unMergeCells(`K${currentRow}:L${currentRow}`);
      } catch (e) {
        console.log("Exception at K Column");
      }

      try {
        sheet.unMergeCells(`M${currentRow}:N${currentRow}`);
      } catch (e) {
        console.log("Exception at M column");
      }


      sheet.mergeCells(`D${currentRow}:I${currentRow}`);
      sheet.mergeCells(`K${currentRow}:L${currentRow}`);
      sheet.mergeCells(`M${currentRow}:N${currentRow}`);*/

      if (item.type === "section") {

        //console.log("Section Current row:", currentRow);

        bColumn.value = null;

        activityCell.font = {
          name: "Cambria",
          size: 11,
          bold: true
        };

        activityCell.value = item.activity || "";

        activityCell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFD9EAD3" }
        };

        activityCell.alignment = {
          vertical: "middle",
          horizontal: "left",
          wrapText: true
        };
        startDateCell.alignment = {
          vertical: "middle",
          horizontal: "center"
        };

        startDateCell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFD9EAD3" }
        };

        endDateCell.alignment = {
          vertical: "middle",
          horizontal: "center"
        };

        endDateCell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFD9EAD3" }
        };

      } else {
        //console.log("responsible Current row:", currentRow);

        bColumn.value = null;

        activityCell.value = item.activity || "";

        activityCell.font = {
          bold: false
        };

        responsibleCell.value = item.responsible || "";

        activityCell.alignment = {
          vertical: "middle",
          horizontal: "left",
          wrapText: true
        };

        activityCell.fill = null;
        startDateCell.fill = null;
        endDateCell.fill = null;

        startDateCell.alignment = {
          vertical: "middle",
          horizontal: "center"
        };

        endDateCell.alignment = {
          vertical: "middle",
          horizontal: "center"
        };

        if (item.startDate) {
          startDateCell.value = new Date(item.startDate);
          startDateCell.numFmt = "DD-MMM-YY";
        }

        if (item.endDate) {
          endDateCell.value = new Date(item.endDate);
          endDateCell.numFmt = "DD-MMM-YY";
        }

      }
      try {
        sheet.unMergeCells(`D${currentRow}:I${currentRow}`);
      } catch (e) {
        console.log("Exception at D column");
      }

      try {
        sheet.unMergeCells(`K${currentRow}:L${currentRow}`);
      } catch (e) {
        console.log("Exception at K Column");
      }

      try {
        sheet.unMergeCells(`M${currentRow}:N${currentRow}`);
      } catch (e) {
        console.log("Exception at M column");
      }


      sheet.mergeCells(`D${currentRow}:I${currentRow}`);
      sheet.mergeCells(`K${currentRow}:L${currentRow}`);
      sheet.mergeCells(`M${currentRow}:N${currentRow}`);
      currentRow++;
    });

    // =====================================================
    // END: Dynamic Row Insert for Implementation Plan
    // =====================================================

    //Ragu01-start
    //Generate row
    let newrow = generateRow;
    const row = sheet.insertRow(newrow, []);
    const testCell = row.getCell(4);
    testCell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFD9EAD3" }
    }
    //Ragu01-End

    //Ragu01-Start
    /*
    //////////////////////////////////////////////////////
    // CONTROL PLAN (NOW SAFE)
    //////////////////////////////////////////////////////

    for (let i = 0; i < controlPlan.length; i++) {
      const row = controlPlanStartRow + i;

      try {
        sheet.unMergeCells(`D${row}:F${row}`);
      } catch (e) {
        console.log("Exception at D column");
      }
      sheet.mergeCells(`D${row}:F${row}`);

      sheet.getCell(`D${row}`).value = controlPlan[i].action || "";
      sheet.getCell(`H${row}`).value = controlPlan[i].frequency || "";
      sheet.getCell(`I${row}`).value = controlPlan[i].triggeredBy || "";
    }

    //////////////////////////////////////////////////////
    // PROJECT Y (NOW SAFE)
    //////////////////////////////////////////////////////
    try {
      sheet.unMergeCells(`J${controlPlanStartRow}:M${controlPlanStartRow}`);
    } catch (e) {
      console.log("Exception at J column");
    }

    sheet.mergeCells(`J${controlPlanStartRow}:M${controlPlanStartRow}`);

    sheet.getCell(`J${controlPlanStartRow}`).value = data.projectY || "";

    //////////////////////////////////////////////////////
    // FINAL BENEFITS (NOW SAFE)
    //////////////////////////////////////////////////////

    /* for (i = 0; i < finalBenefitsRow.length; i++) {
       const row1 = finalBenefitsRow + i;
 
 
       try {
         sheet.unMergeCells(`J${row1}:P${row1}`);
       } catch (e) {
         console.log("Exception at J column");
       }
 
       sheet.mergeCells(`J${row1}:P${row1}`);*/

    /*sheet.getCell(`J${finalBenefitsRow}`).value = {
      richText: [
        { text: "Quantitative Benefits:\n", font: { bold: true } },
        { text: `${data.expectedBenefits?.quantitativeBenefits || ""}\n\n` },
        { text: "Qualitative Benefits:\n", font: { bold: true } },
        { text: `${data.expectedBenefits?.qualitativeBenefits || ""}` }
      ]
      //  }
    };*/

    //////////////////////////////////////////////////////
    // SCHEDULE START / END DATES
    //////////////////////////////////////////////////////

    if (minStart) {
      const startCell = sheet.getCell("L5"); // 🔁 change cell if needed
      startCell.value = minStart;
      startCell.numFmt = "DD-MMM-YY";
    }

    if (maxEnd) {
      const endCell = sheet.getCell("N5"); // 🔁 change cell if needed
      endCell.value = maxEnd;
      endCell.numFmt = "DD-MMM-YY";
    }

    //////////////////////////////////////////////////////
    // ✅ OPTIONAL: Preserve wrapping (important)
    //////////////////////////////////////////////////////
    [
      "D7", "D11", "D15", "J7", "J11"
    ].forEach(cell => {
      sheet.getCell(cell).alignment = { vertical: "top", wrapText: true };
    });


    //////////////////////////////////////////////////////
    // ✅ SEND FILE
    //////////////////////////////////////////////////////

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.setHeader(
      "Content-Disposition",
      "attachment; filename=Service_Improvement_Output.xlsx"
    );

    await workbook.xlsx.write(res);
    res.end();

  } catch (err) {
    console.error(err);
    res.status(500).send("Error generating Excel");
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});