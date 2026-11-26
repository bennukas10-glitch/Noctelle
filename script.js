const composeModal = document.getElementById("composeModal");
const profileModal = document.getElementById("profileModal");

const composeBtn = document.getElementById("composeBtn");
const editProfileBtn = document.getElementById("editProfileBtn");
const closeCompose = document.getElementById("closeCompose");
const closeProfile = document.getElementById("closeProfile");

const lettersFeed = document.getElementById("lettersFeed");
const emptyState = document.getElementById("emptyState");

// Default Profile State
let profileData = JSON.parse(localStorage.getItem("noctelle_profile")) || {
    avatar: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=500&auto=format&fit=crop&q=80",
    name: "@corvus.scriptor",
    role: "Archivist of Midnight Thoughts",
    bio: "Collecting pressed botanicals, ink-stained margins, and letters never sent. Writing by candlelight until dawn breaks.",
    tags: ["#darkacademia", "#epistles", "#nocturne"]
};

let lettersData = JSON.parse(localStorage.getItem("noctelle_letters")) || [];

// Render Profile Dossier
function renderProfile() {
    document.getElementById("profileAvatar").src = profileData.avatar;
    document.getElementById("profileName").textContent = profileData.name;
    document.getElementById("profileRole").textContent = profileData.role;
    document.getElementById("profileBio").textContent = profileData.bio;

    const tagsContainer = document.getElementById("profileTags");
    tagsContainer.innerHTML = profileData.tags
        .map(tag => `<span>${tag.startsWith("#") ? tag : "#" + tag}</span>`)
        .join("");
}

// Render All Letters
function renderLetters() {
    const existingCards = lettersFeed.querySelectorAll(".parchment-letter");
    existingCards.forEach(card => card.remove());

    if (lettersData.length === 0) {
        emptyState.style.display = "block";
        return;
    }

    emptyState.style.display = "none";

    lettersData.forEach((letter, index) => {
        const article = document.createElement("article");
        article.className = "parchment-letter";

        const photoHTML = letter.imageUrl ? `
            <div class="scrapbook-photo">
                <img src="${letter.imageUrl}" alt="Attached Keepsake">
                ${letter.caption ? `<span class="photo-caption">${letter.caption}</span>` : ""}
            </div>
        ` : "";

        const tagsHTML = (letter.tags && letter.tags.length > 0)
            ? letter.tags.map(t => `<span>${t.startsWith("#") ? t : "#" + t}</span>`).join("")
            : `<span>#noctelle</span>`;

        article.innerHTML = `
            <div class="letter-meta">
                <span class="recipient">To: <strong>${letter.recipient}</strong></span>
                <div class="meta-right">
                    <span class="date">${letter.date}</span>
                    <button class="delete-letter-btn" data-index="${index}" title="Discard Letter">Discard</button>
                </div>
            </div>
            ${photoHTML}
            <div class="letter-content">
                <p class="salutation">${letter.salutation}</p>
                <p>${letter.bodyText.replace(/\n/g, "<br>")}</p>
                <p class="sign-off">Yours in ink & shadow,<br><em>${letter.sender}</em></p>
            </div>
            <div class="letter-footer">
                <div class="tags">${tagsHTML}</div>
                <div class="wax-stamp" title="Sealed">❦</div>
            </div>
        `;

        lettersFeed.appendChild(article);
    });

    // Attach Delete Handlers
    document.querySelectorAll(".delete-letter-btn").forEach(btn => {
        btn.addEventListener("click", function() {
            const idx = parseInt(this.getAttribute("data-index"));
            lettersData.splice(idx, 1);
            localStorage.setItem("noctelle_letters", JSON.stringify(lettersData));
            renderLetters();
        });
    });
}

// Open Compose Modal
composeBtn.onclick = () => composeModal.style.display = "flex";
closeCompose.onclick = () => composeModal.style.display = "none";

// Open Edit Profile Modal (Pre-fill current values)
editProfileBtn.onclick = () => {
    document.getElementById("editNameInput").value = profileData.name;
    document.getElementById("editRoleInput").value = profileData.role;
    document.getElementById("editBioInput").value = profileData.bio;
    document.getElementById("editTagsInput").value = profileData.tags.join(" ");
    profileModal.style.display = "flex";
};
closeProfile.onclick = () => profileModal.style.display = "none";

window.onclick = (e) => {
    if (e.target === composeModal) composeModal.style.display = "none";
    if (e.target === profileModal) profileModal.style.display = "none";
};

// Save Updated Profile Dossier
document.getElementById("profileForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const rawTags = document.getElementById("editTagsInput").value.trim();
    const parsedTags = rawTags
        ? rawTags.split(/[\s,]+/).filter(Boolean).map(t => t.startsWith("#") ? t : "#" + t)
        : [];

    const saveProfile = (newAvatarUrl) => {
        profileData = {
            avatar: newAvatarUrl || profileData.avatar,
            name: document.getElementById("editNameInput").value,
            role: document.getElementById("editRoleInput").value,
            bio: document.getElementById("editBioInput").value,
            tags: parsedTags
        };
        localStorage.setItem("noctelle_profile", JSON.stringify(profileData));
        renderProfile();
        profileModal.style.display = "none";
        document.getElementById("editAvatarInput").value = "";
    };

    const avatarFile = document.getElementById("editAvatarInput").files[0];
    if (avatarFile) {
        const reader = new FileReader();
        reader.onload = (event) => saveProfile(event.target.result);
        reader.readAsDataURL(avatarFile);
    } else {
        saveProfile();
    }
});

// Dispatch New Letter
document.getElementById("letterForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const recipient = document.getElementById("recipientInput").value;
    const salutation = document.getElementById("salutationInput").value;
    const caption = document.getElementById("captionInput").value;
    const bodyText = document.getElementById("bodyInput").value;
    const rawLetterTags = document.getElementById("letterTagsInput").value.trim();
    const parsedLetterTags = rawLetterTags
        ? rawLetterTags.split(/[\s,]+/).filter(Boolean).map(t => t.startsWith("#") ? t : "#" + t)
        : [];

    const today = new Date().toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric"
    });

    const addLetter = (imageUrl = null) => {
        lettersData.unshift({
            recipient,
            salutation,
            caption,
            bodyText,
            sender: profileData.name,
            date: today,
            imageUrl,
            tags: parsedLetterTags
        });
        localStorage.setItem("noctelle_letters", JSON.stringify(lettersData));
        renderLetters();
        document.getElementById("letterForm").reset();
        composeModal.style.display = "none";
    };

    const imageFile = document.getElementById("imageUpload").files[0];
    if (imageFile) {
        const reader = new FileReader();
        reader.onload = (event) => addLetter(event.target.result);
        reader.readAsDataURL(imageFile);
    } else {
        addLetter();
    }
});

// Initial Render
renderProfile();
renderLetters();