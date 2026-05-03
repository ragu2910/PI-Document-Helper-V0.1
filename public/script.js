let initialTableHTML = "";
async function submitProblem() {

    const generateBtn = document.getElementById("generateBtn");
    const customer = document.getElementById("customerInput").value;
    const market = document.getElementById("marketInput").value;
    const application = document.getElementById("applicationInput").value;
    const functionality = document.getElementById("functionalityInput").value;
    const problemText = document.getElementById("problemInput").value;

    if (customer.trim() === "") {
        alert("Please enter the customer name");
        return;
    }
    if (problemText.trim() === "") {
        alert("Please enter a problem statement.");
        return;
    }

    try {
        // ✅ Disable button + show loader
        generateBtn.disabled = true;
        generateBtn.style.opacity = "0.6";
        generateBtn.style.cursor = "not-allowed";
        document.getElementById("loadingSpinner").style.display = "block";
        document.getElementById("resultSection").style.display = "none";

        const response = await fetch("/generate", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                customer: customer,
                market: market,
                application: application,
                functionality: functionality,
                problem: problemText
            })
        });

        // ✅ Handle API errors properly
        if (!response.ok) {
            throw new Error("API request failed");
        }

        const data = await response.json();
        // ✅ Store data
        sessionStorage.setItem("aiData", JSON.stringify(data));

        //document.getElementById("loadingSpinner").style.display = "none";
        //document.getElementById("resultSection").style.display = "block";

        // ✅ Populate UI
        document.getElementById("title").innerText = data.title || "";
        document.getElementById("businessCase").innerText = data.businessCase || "";
        document.getElementById("problemStatement").innerText = data.problemStatement || "";
        document.getElementById("goalStatement").innerText = data.goalStatement || "";
        document.getElementById("inScope").innerText = data.inScope || "";
        document.getElementById("outOfScope").innerText = data.outOfScope || "";
        document.getElementById("bigY").innerText = data.bigY || "";
        document.getElementById("organizationalKPI").innerText = data.organizationalKPI || "";
        document.getElementById("qualitativeBenefits").innerText = data.expectedBenefits?.qualitativeBenefits || "";
        document.getElementById("quantitativeBenefits").innerText = data.expectedBenefits?.quantitativeBenefits || "";
        document.getElementById("improvementContribution").innerText = data.improvementContribution || "";
        document.getElementById("improvementStrategy").innerText = data.improvementStrategy || "";
        document.getElementById("mainImprovementAction").innerText = data.mainImprovementAction || "";
        document.getElementById("listOfImprovements").innerText = data.listOfImprovements || "";
        document.getElementById("stakeHolders").innerText = data.stakeHolders || "";
        document.getElementById("projectY").innerText = data.projectY || "";

        // ✅ NEW: Populate Control Plan Table (Dynamic)
        const tableBody = document.querySelector("#controlPlanTable tbody");
        tableBody.innerHTML = "";

        // Safety check
        if (Array.isArray(data.controlPlan)) {
            data.controlPlan.forEach(item => {
                const row = `
            <tr>
                <td>${item.action || ""}</td>
                <td>${item.frequency || ""}</td>
                <td>${item.triggeredBy || ""}</td>
            </tr>
        `;
                tableBody.innerHTML += row;
            });
        }

        document.getElementById("resultSection").style.display = "block";

    } catch (error) {
        console.error("Error:", error);
        alert("Something went wrong. Please try again.");
    } finally {
        // ✅ ALWAYS reset button + loader (CRITICAL FIX)
        // generateBtn.disabled = false;
        // generateBtn.style.opacity = "1";
        // generateBtn.style.cursor = "pointer";

        document.getElementById("loadingSpinner").style.display = "none";
    }
}

function resetPage() {

    // console.log("✅ resetPage triggered");

    // Clear input fields
    document.getElementById("customerInput").value = "";
    document.getElementById("marketInput").value = "";
    document.getElementById("applicationInput").value = "";
    document.getElementById("functionalityInput").value = "";
    document.getElementById("problemInput").value = "";

    // Hide results
    document.getElementById("resultSection").style.display = "none";
    document.getElementById("implementationSection").style.display = "none";

    // Clear output fields
    const outputIds = [
        "title",
        "businessCase",
        "problemStatement",
        "goalStatement",
        "inScope",
        "outOfScope",
        "bigY",
        "organizationalKPI",
        "qualitativeBenefits",
        "quantitativeBenefits"
    ];

    outputIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerText = "";
    });
    // Reset control plan table
    const controlTable = document.querySelector("#controlPlanTable tbody");
    if (controlTable) controlTable.innerHTML = "";

    // ✅ Reset Implementation Table
    const tableBody = document.querySelector("#activityTable tbody");
    if (tableBody && initialTableHTML) {
        tableBody.innerHTML = initialTableHTML;
    }
    // ✅ BONUS: Clear stored AI data
    sessionStorage.removeItem("aiData");
    //enable button
    const generateBtn = document.getElementById("generateBtn");
    // console.log("Before reset:", generateBtn.disabled);
    generateBtn.disabled = false;
    generateBtn.style.opacity = "1";
    generateBtn.style.cursor = "pointer";
    //console.log("After reset:", generateBtn.disabled);
    //disable download button
    //document.querySelector("button[onclick='downloadExcel()']").disabled = true;
    const downloadButtons = document.querySelectorAll("button[onclick='downloadExcel()']");
    downloadButtons.forEach(btn => btn.disabled = true);
}

window.onload = () => {
    // console.log("Page loaded - capturing table state");

    const tableBody = document.querySelector("#activityTable tbody");
    if (tableBody) {
        initialTableHTML = tableBody.innerHTML;
    }
};

document.getElementById("refreshBtn").addEventListener("click", resetPage);
document.getElementById("bottomRefreshBtn").addEventListener("click", resetPage);
//may be i will need it in future. lets not worry about this func now.
/* function goToEditPage() {
 
    const piData = {
        title: document.getElementById("title").innerText,
        businessCase: document.getElementById("businessCase").innerText,
        problemStatement: document.getElementById("problemStatement").innerText,
        goalStatement: document.getElementById("goalStatement").innerText,
        inScope: document.getElementById("inScope").innerText,
        outOfScope: document.getElementById("outOfScope").innerText,
        bigY: document.getElementById("bigY").innerText,
        organizationalKPI: document.getElementById("organizationalKPI").innerText,
        qualitativeBenefits: document.getElementById("qualitativeBenefits").innerText,
        quantitativeBenefits: document.getElementById("quantitativeBenefits").innerText
    };
 
    localStorage.setItem("piDocumentData", JSON.stringify(piData));
 
    window.location.href = "edit.html";
} */
async function downloadExcel() {

    const data = JSON.parse(sessionStorage.getItem("aiData"));

    if (!data) {
        alert("No data available. Please generate first.");
        return;
    }
    const implementationData = getImplementationData();
    /* const response = await fetch("/download-excel", {
         method: "POST",
         headers: {
             "Content-Type": "application/json"
         },
         body: JSON.stringify(data, implementationData: implementationData)
     });*/
    // ✅ Merge both into ONE payload (IMPORTANT FIX) 
    const payload = { ...data, implementationData: implementationData };
    console.log("Sending payload:", payload); // Debug 
    // // ✅ Call backend API 
    const response = await fetch("/download-excel", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"

        },
        body: JSON.stringify(payload)
    });
    if (!response.ok) {
        throw new Error("Failed to generate Excel");
    }

    const blob = await response.blob();

    const link = document.createElement("a");
    link.href = window.URL.createObjectURL(blob);
    link.download = "Service_Improvement_Output.xlsx";
    link.click();
}
function toggleProceed() {
    const checkbox = document.getElementById("validationCheckbox");
    const proceedBtn = document.getElementById("proceedBtn");

    proceedBtn.disabled = !checkbox.checked;
}

function showImplementationSection() {
    document.getElementById("implementationSection").style.display = "block";
}

function createRowHTML() {
    return `
        <td contenteditable="true"></td>
        <td contenteditable="true"></td>
        <td><input type="date"></td>
        <td><input type="date"></td>
        <td class="action-cell">
            <button class="icon-btn" onclick="moveUp(this)" title="Move Up">⬆️</button>
            <button class="icon-btn" onclick="moveDown(this)" title="Move Down">⬇️</button>
            <button class="icon-btn" onclick="insertBelow(this)" title="Insert Below">➕</button>
            <button class="icon-btn delete-btn" onclick="deleteRow(this)" title="Delete">🗑️</button>
        </td>
    `;
}

function addRow() {
    const table = document.getElementById("activityTable").getElementsByTagName('tbody')[0];
    const newRow = table.insertRow();
    newRow.innerHTML = createRowHTML();
}

function moveUp(btn) {
    const row = btn.closest("tr");
    const prev = row.previousElementSibling;

    if (!prev || prev.classList.contains("section-row")) return;

    row.parentNode.insertBefore(row, prev);
}

function moveDown(btn) {
    const row = btn.closest("tr");
    const next = row.nextElementSibling;

    if (!next || next.classList.contains("section-row")) return;

    row.parentNode.insertBefore(next, row);
}

function insertBelow(btn) {
    const row = btn.closest("tr");
    const newRow = row.parentNode.insertRow(row.rowIndex);

    newRow.innerHTML = createRowHTML();
}
function deleteRow(btn) {
    const row = btn.closest("tr");

    if (row.classList.contains("section-row")) {
        alert("Cannot delete section header");
        return;
    }

    row.remove();
}

function getImplementationData() {
    const table = document.getElementById("activityTable").getElementsByTagName("tbody")[0];
    const rows = table.rows;

    let activities = [];

    for (let i = 0; i < rows.length; i++) {
        const row = rows[i];

        // SECTION ROW
        if (row.classList.contains("section-row")) {
            activities.push({
                type: "section",
                activity: row.innerText.trim()
            });
        } else {
            const cells = row.cells;

            activities.push({
                type: "activity",
                activity: cells[0].innerText.trim(),
                responsible: cells[1].innerText.trim(),
                startDate: cells[2].querySelector("input")?.value,
                endDate: cells[3].querySelector("input")?.value
            });
        }
    }

    return activities;
}