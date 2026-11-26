// Modal Elements
const composeModal = document.getElementById("composeModal");
const profileModal = document.getElementById("profileModal");

const composeBtn = document.getElementById("composeBtn");
const editProfileBtn = document.getElementById("editProfileBtn");

const closeCompose = document.getElementById("closeCompose");
const closeProfile = document.getElementById("closeProfile");

// Open & Close Modals
composeBtn.onclick = () => composeModal.style.display = "flex";
editProfileBtn.onclick = () => profileModal.style.display = "flex";

closeCompose.onclick = () => composeModal.style.display = "none";
closeProfile.onclick = () => profileModal.style.display = "none";

window.onclick = (e) => {
    if (e.target === composeModal) composeModal.style.display = "none";
    if (e.target === profileModal) profileModal.style.display = "none";
};

// Handle Profile Dossier Update
const profileForm = document.getElementById("profileForm");
profileForm.addEventListener("submit", function(e) {
    e.preventDefault();
    const newName = document.getElementById("editNameInput").value;
    const newBio = document.getElementById("editBioInput").value;

    document.getElementById("profileName").textContent = newName;
    document.getElementById("profileBio").textContent = newBio;
    profileModal.style.display = "none";
});

// Handle Composing & Dispatching a New Digital Letter
const letterForm = document.getElementById("letterForm");
const lettersFeed = document.getElementById("lettersFeed");

letterForm.addEventListener("submit", function(e) {
    e.preventDefault();

    const recipient = document.getElementById("recipientInput").value;
    const salutation = document.getElementById("salutationInput").value;
    const caption = document.getElementById("captionInput").value;
    const bodyText = document.getElementById("bodyInput").value;
    const sender = document.getElementById("profileName").textContent;
    const imageFile = document.getElementById("imageUpload").files[0];

    const today = new Date().toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric"
    });

    const createLetterCard = (imageUrl = null) => {
        const article = document.createElement("article");
        article.className = "parchment-letter";

        let photoHTML = "";
        if (imageUrl) {
            photoHTML = `
                <div class="scrapbook-photo">
                    <img src="${imageUrl}" alt="Attached Keepsake">
                    ${caption ? `<span class="photo-caption">${caption}</span>` : ""}
                </div>
            `;
        }

        article.innerHTML = `
            <div class="letter-meta">
                <span class="recipient">To: <strong>${recipient}</strong></span>
                <span class="date">${today}</span>
            </div>
            ${photoHTML}
            <div class="letter-content">
                <p class="salutation">${salutation}</p>
                <p>${bodyText.replace(/\n/g, "<br>")}</p>
                <p class="sign-off">Yours in ink & shadow,<br><em>${sender}</em></p>
            </div>
            <div class="letter-footer">
                <div class="tags">
                    <span>#noctelle</span>
                    <span>#dispatched</span>
                </div>
                <div class="wax-stamp" title="Sealed">❦</div>
            </div>
        `;

        lettersFeed.prepend(article);
        letterForm.reset();
        composeModal.style.display = "none";
    };

    // If user uploaded an image, read it and render the letter
    if (imageFile) {
        const reader = new FileReader();
        reader.onload = function(event) {
            createLetterCard(event.target.result);
        };
        reader.readAsDataURL(imageFile);
    } else {
        createLetterCard();
    }
});