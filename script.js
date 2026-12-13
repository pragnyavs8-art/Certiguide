
// Show Add Certificate Form
function showAddForm() {
    document.getElementById("addForm").style.display = "block";
    document.getElementById("certificateList").innerHTML = "";
}

// Create database for storing certificate files

let db;

let request = indexedDB.open("CertiGuideDB", 1);

request.onupgradeneeded = function(event) {
    db = event.target.result;

    db.createObjectStore("certificateFiles", {
        keyPath: "id"
    });
};

request.onsuccess = function(event) {
    db = event.target.result;
    console.log("Database is ready!");
};

request.onerror = function() {
    console.error("Database error:", request.error);
};

// Show all Certificates
function showCertificates() {

    document.getElementById("addForm").style.display = "none";

    let certificates = JSON.parse(localStorage.getItem("certificates")) || [];

    let list = document.getElementById("certificateList");
    list.innerHTML = "<h2>All Certificates</h2>";

    if (certificates.length === 0) {
        list.innerHTML += "<p>No certificates found.</p>";
        return;
    }

    certificates.forEach(function(cert) {

        let item = document.createElement("div");

        item.innerHTML = `
            <h3>${cert.name}</h3>
            <p>Certificate ID: ${cert.id}</p>
            <p>Organization: ${cert.organization}</p>
            <p>Category: ${cert.category}</p>
            <p>Completion Date: ${cert.date}</p>
        `;

        if (cert.hasFile) {

            let viewButton = document.createElement("button");

           viewButton.type = "button";
           viewButton.textContent = "View Certificate";
            

           viewButton.onclick = function() {
             alert("View button is working!");
             viewCertificate(cert.id);
};

            let downloadButton = document.createElement("button");
            downloadButton.type = "button";
            downloadButton.textContent = "Download Certificate";
            downloadButton.onclick = function() {
                downloadCertificate(cert.id);
            };

            item.appendChild(viewButton);
            item.appendChild(downloadButton);

        } else {
            item.innerHTML += "<p>No file uploaded.</p>";
        }

        let line = document.createElement("hr");
item.appendChild(line);

list.appendChild(item);
    });
}

// View Certificate
function viewCertificate(id) {
    alert("View button clicked! ID: " + id);

    // Open a new tab immediately
    let newTab = window.open("about:blank", "_blank");

    if (!newTab) {
        alert("Please allow pop-ups for CertiGuide!");
        return;
    }

    let transaction = db.transaction(
        ["certificateFiles"], "readonly"
    );

    let store = transaction.objectStore("certificateFiles");
    let request = store.get(id);

    request.onsuccess = function() {

        if (request.result && request.result.file) {

            let url = URL.createObjectURL(request.result.file);

            newTab.location.href = url;

        } else {
            newTab.close();
            alert("Certificate file not found!");
        }
    };

    request.onerror = function() {
        newTab.close();
        alert("Unable to open certificate!");
    };
}

// Download Certificate
function downloadCertificate(id) {

    let transaction = db.transaction("certificateFiles", "readonly");
    let store = transaction.objectStore("certificateFiles");
    let request = store.get(id);

    request.onsuccess = function() {

        if (request.result) {

            let url = URL.createObjectURL(request.result.file);

            let link = document.createElement("a");
            link.href = url;
            link.download = request.result.fileName;

            link.click();

            setTimeout(function() {
                URL.revokeObjectURL(url);
            }, 1000);

        } else {
            alert("Certificate file not found!");
        }
    };
}

// Add a New Certificate
async function addCertificate() {

    let id = document.getElementById("certificateId").value.trim();
    let name = document.getElementById("certificateName").value.trim();
    let organization = document.getElementById("organization").value.trim();
    let category = document.getElementById("category").value.trim();
    let date = document.getElementById("completionDate").value;

    let fileInput = document.getElementById("certificateFile");
    let file = fileInput.files[0];

    if (!id || !name || !organization || !category || !date) {
        alert("Please fill all the fields!");
        return;
    }

    let certificates = JSON.parse(localStorage.getItem("certificates")) || [];

    let exists = certificates.some(function(cert) {
        return cert.id === id;
    });

    if (exists) {
        alert("Certificate ID already exists!");
        return;
    }

    if (file) {
        let allowedTypes = [
            "application/pdf",
            "image/jpeg",
            "image/png"
        ];

        if (!allowedTypes.includes(file.type)) {
            alert("Only PDF, JPG and PNG files are allowed!");
            return;
        }
    }

    if (!db) {
        alert("Certificate storage is not ready. Please refresh and try again.");
        return;
    }

    try {

        if (file) {
            await new Promise((resolve, reject) => {

                let transaction = db.transaction(
                    ["certificateFiles"], "readwrite"
                );

                transaction.objectStore("certificateFiles").put({
                    id: id,
                    file: file,
                    fileName: file.name,
                    fileType: file.type
                });

                transaction.oncomplete = resolve;
                transaction.onerror = () => reject(transaction.error);
                transaction.onabort = () => reject(transaction.error);
            });
        }

        let certificate = {
            id: id,
            name: name,
            organization: organization,
            category: category,
            date: date,
            hasFile: !!file
        };

        certificates.push(certificate);

        localStorage.setItem("certificates", JSON.stringify(certificates));

        updateDashboardCount();

        alert("Certificate added successfully!");

        document.getElementById("certificateId").value = "";
        document.getElementById("certificateName").value = "";
        document.getElementById("organization").value = "";
        document.getElementById("category").value = "";
        document.getElementById("completionDate").value = "";
        fileInput.value = "";

        document.getElementById("addForm").style.display = "none";

    } catch (error) {
        alert("Unable to save certificate file. Please try again.");
    }
}

function updateCertificate() {

    let id = prompt("Enter Certificate ID to update:");

    if (id === null || id.trim() === "") {
        return;
    }

    let certificates = JSON.parse(localStorage.getItem("certificates")) || [];

    let index = certificates.findIndex(function(cert) {
        return cert.id === id.trim();
    });

    if (index === -1) {
        alert("Certificate not found!");
        return;
    }

    let cert = certificates[index];

    let name = prompt("Enter new Certificate Name:", cert.name);
    if (name === null) return;

    let organization = prompt("Enter new Organization:", cert.organization);
    if (organization === null) return;

    let category = prompt("Enter new Category:", cert.category);
    if (category === null) return;

    let date = prompt("Enter new Completion Date (YYYY-MM-DD):", cert.date);
    if (date === null) return;

    if (!name.trim() || !organization.trim() ||
        !category.trim() || !date.trim()) {
        alert("Fields cannot be empty!");
        return;
    }

    cert.name = name.trim();
    cert.organization = organization.trim();
    cert.category = category.trim();
    cert.date = date.trim();

    localStorage.setItem("certificates", JSON.stringify(certificates));

    alert("Certificate updated successfully!");

    showCertificates();
}

function deleteCertificate() {

    let id = prompt("Enter Certificate ID to delete:");

    if (id === null || id.trim() === "") {
        return;
    }

    let certificates = JSON.parse(localStorage.getItem("certificates")) || [];

    let index = certificates.findIndex(function(cert) {
        return cert.id === id.trim();
    });

    if (index === -1) {
        alert("Certificate not found!");
        return;
    }

    let confirmDelete = confirm("Are you sure you want to delete this certificate?");

    if (!confirmDelete) {
        return;
    }

    // Delete uploaded file from IndexedDB
let transaction = db.transaction(
    ["certificateFiles"], "readwrite"
);

let store = transaction.objectStore("certificateFiles");

store.delete(id.trim());

certificates.splice(index, 1);

    localStorage.setItem("certificates", JSON.stringify(certificates));
    updateDashboardCount();

    alert("Certificate deleted successfully!");

    showCertificates();
}

function updateDashboardCount() {

    let certificates =
        JSON.parse(localStorage.getItem("certificates")) || [];

    // Total Certificates
    document.getElementById("totalCertificates").textContent =
        certificates.length;

    // Total Categories
    let categories = [...new Set(
        certificates.map(cert =>
            (cert.category || "").trim().toLowerCase()
        ).filter(Boolean)
    )];

    document.getElementById("totalCategories").textContent =
        categories.length;

    // Total Organizations
    let organizations = [...new Set(
        certificates.map(cert =>
            (cert.organization || "").trim().toLowerCase()
        ).filter(Boolean)
    )];

    document.getElementById("totalOrganizations").textContent =
        organizations.length;

        updateRecentCertificates();
}
function updateRecentCertificates() {

    let certificates =
        JSON.parse(localStorage.getItem("certificates")) || [];

    let recent = certificates.slice(-5).reverse();

    let container =
        document.getElementById("recentCertificates");

    if (recent.length === 0) {
        container.innerHTML = "<p>No certificates added yet.</p>";
        return;
    }

    container.innerHTML = "";

    recent.forEach(cert => {
        container.innerHTML += `
            <div class="recent-card">
                <h3>${cert.name}</h3>
                <p>Organization: ${cert.organization}</p>
                <p>Category: ${cert.category}</p>
            </div>
        `;
    });
}

// Display the count when the website opens
updateDashboardCount();

// Download Backup of Certificates
async function backupCertificates() {

    let certificates =
        JSON.parse(localStorage.getItem("certificates")) || [];

    if (!db) {
        alert("Storage is not ready. Please refresh and try again.");
        return;
    }

    try {

        let files = await new Promise((resolve, reject) => {

            let transaction = db.transaction(
                ["certificateFiles"], "readonly"
            );

            let store = transaction.objectStore("certificateFiles");
            let request = store.getAll();

            request.onsuccess = function() {
                resolve(request.result);
            };

            request.onerror = function() {
                reject(request.error);
            };
        });

        let backupFiles = [];

        for (let item of files) {

            let fileData = await new Promise((resolve, reject) => {

                let reader = new FileReader();

                reader.onload = function() {
                    resolve(reader.result);
                };

                reader.onerror = function() {
                    reject(reader.error);
                };

                reader.readAsDataURL(item.file);
            });

            backupFiles.push({
                id: item.id,
                fileName: item.fileName,
                fileType: item.fileType,
                fileData: fileData
            });
        }

        let backupData = {
            certificates: certificates,
            files: backupFiles
        };

        let blob = new Blob(
            [JSON.stringify(backupData)],
            { type: "application/json" }
        );

        let url = URL.createObjectURL(blob);

        let link = document.createElement("a");
        link.href = url;
        link.download = "CertiGuide_Backup.json";

        link.click();

        URL.revokeObjectURL(url);

        alert("Backup downloaded successfully!");

    } catch (error) {

        alert("Unable to create backup. Please try again.");
        console.error(error);

    }
}
// Restore Backup of Certificates
async function restoreBackup() {

    let fileInput = document.getElementById("backupFile");

    fileInput.click();

}

// Restore Backup of Certificates
async function restoreBackup() {

    let fileInput = document.getElementById("backupFile");
    let file = fileInput.files[0];

    if (!file) return;

    try {
        let backupData = JSON.parse(await file.text());

        if (
            !Array.isArray(backupData.certificates) ||
            !Array.isArray(backupData.files)
        ) {
            throw new Error("Invalid backup");
        }

        let certificates = backupData.certificates;
        let ids = new Set();

        for (let cert of certificates) {
            if (
                !cert.id || ids.has(cert.id) ||
                typeof cert.name !== "string" ||
                typeof cert.organization !== "string" ||
                typeof cert.category !== "string" ||
                typeof cert.date !== "string"
            ) {
                throw new Error("Invalid certificate details");
            }
            ids.add(cert.id);
        }

        let restoredFiles = [];

        for (let item of backupData.files) {
            if (
                !ids.has(item.id) ||
                typeof item.fileData !== "string" ||
                !item.fileData.startsWith("data:") ||
                typeof item.fileName !== "string" ||
                !["application/pdf", "image/jpeg", "image/png"].includes(item.fileType)
            ) {
                throw new Error("Invalid file data");
            }

            let response = await fetch(item.fileData);
            let blob = await response.blob();

            if (blob.type !== item.fileType) {
                throw new Error("File type mismatch");
            }

            restoredFiles.push({
                id: item.id,
                file: blob,
                fileName: item.fileName,
                fileType: item.fileType
            });
        }

        if (!db) {
            throw new Error("Database not ready");
        }

        if (!confirm("This will replace your current certificates. Continue?")) {
            return;
        }

        await new Promise((resolve, reject) => {
            let transaction = db.transaction(
                ["certificateFiles"], "readwrite"
            );

            let store = transaction.objectStore("certificateFiles");
            store.clear();

            restoredFiles.forEach(item => store.put(item));

            transaction.oncomplete = resolve;
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error);
        });

        localStorage.setItem(
            "certificates",
            JSON.stringify(certificates)
        );

        updateDashboardCount();
        showCertificates();

        alert("Backup restored successfully!");

    } catch (error) {
        console.error(error);
        alert("Unable to restore backup. Please check your backup file.");
    }

    fileInput.value = "";
}

