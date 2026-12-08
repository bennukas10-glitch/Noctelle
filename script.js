import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    doc,
    getDoc,
    setDoc,
    deleteDoc,
    query,
    where
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCp6uF7CzqZLHPV2OUYH5O5ul6QIjH_LRo",
    authDomain: "noctelle-8307a.firebaseapp.com",
    projectId: "noctelle-8307a",
    storageBucket: "noctelle-8307a.firebasestorage.app",
    messagingSenderId: "766587679023",
    appId: "1:766587679023:web:0e7eda9ce769c42a24b1da",
    measurementId: "G-5JKH6LZK3D"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// DOM Elements
const composeModal = document.getElementById("composeModal");
const profileModal = document.getElementById("profileModal");
const authModal = document.getElementById("authModal");

const composeBtn = document.getElementById("composeBtn");
const editProfileBtn = document.getElementById("editProfileBtn");
const closeCompose = document.getElementById("closeCompose");
const closeProfile = document.getElementById("closeProfile");
const closeAuth = document.getElementById("closeAuth");

const openAuthBtn = document.getElementById("openAuthBtn");
const logoutBtn = document.getElementById("logoutBtn");
const authStatus = document.getElementById("authStatus");
const authForm = document.getElementById("authForm");
const authTitle = document.getElementById("authTitle");
const authSubmitBtn = document.getElementById("authSubmitBtn");
const toggleAuthModeBtn = document.getElementById("toggleAuthModeBtn");
const handleFieldGroup = document.getElementById("handleFieldGroup");

const tabInbox = document.getElementById("tabInbox");
const tabSent = document.getElementById("tabSent");
const lettersFeed = document.getElementById("lettersFeed");
const emptyState = document.getElementById("emptyState");

// State
let currentUser = null;
let isRegisterMode = false;
let currentTab = "inbox"; // "inbox" | "sent"

const defaultProfile = {
    avatar: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=500&auto=format&fit=crop&q=80",
    name: "@corvus.scriptor",
    role: "Archivist of Midnight Thoughts",
    bio: "Collecting pressed botanicals, ink-stained margins, and letters never sent. Writing by candlelight until dawn breaks.",
    tags: ["#darkacademia", "#epistles", "#nocturne"]
};

let profileData = { ...defaultProfile };
let lettersData = [];

function normalizeHandle(raw) {
    let clean = (raw || "").trim().toLowerCase();
    if (!clean) return "";
    if (!clean.startsWith("@")) clean = "@" + clean;
    return clean;
}

// Render Profile Dossier
function renderProfile() {
    document.getElementById("profileAvatar").src = profileData.avatar || defaultProfile.avatar;
    document.getElementById("profileName").textContent = profileData.name;
    document.getElementById("profileRole").textContent = profileData.role;
    document.getElementById("profileBio").textContent = profileData.bio;

    const tagsContainer = document.getElementById("profileTags");
    tagsContainer.innerHTML = (profileData.tags || [])
        .map(tag => `<span>${tag.startsWith("#") ? tag : "#" + tag}</span>`)
        .join("");
}

// Load User Profile from Firestore
async function loadUserProfile(user) {
    if (!user) {
        profileData = { ...defaultProfile };
        renderProfile();
        return;
    }

    const userRef = doc(db, "users", user.uid);
    const snap = await getDoc(userRef);

    if (snap.exists()) {
        profileData = { ...defaultProfile, ...snap.data() };
    } else {
        const fallbackHandle = "@" + user.email.split("@")[0].toLowerCase();
        profileData = { ...defaultProfile, name: fallbackHandle };
        await setDoc(userRef, profileData);
    }
    renderProfile();
}

// Fetch Letters from Firestore (Inbox or Sent)
async function loadLetters() {
    if (!currentUser) {
        lettersData = [];
        renderLetters();
        return;
    }

    const myHandle = normalizeHandle(profileData.name);
    const lettersRef = collection(db, "letters");

    const q = currentTab === "inbox"
        ? query(lettersRef, where("recipientHandle", "==", myHandle))
        : query(lettersRef, where("senderUid", "==", currentUser.uid));

    const querySnapshot = await getDocs(q);
    const list = [];
    querySnapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() });
    });

    list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    lettersData = list;
    renderLetters();
}

// Render Letters
function renderLetters() {
    const existingCards = lettersFeed.querySelectorAll(".parchment-letter");
    existingCards.forEach(card => card.remove());

    if (!currentUser) {
        emptyState.style.display = "block";
        emptyState.querySelector(".empty-sub").innerHTML =
            "Click <strong>Sign In / Register</strong> in the top-left corner to read and send epistles.";
        return;
    }

    if (lettersData.length === 0) {
        emptyState.style.display = "block";
        emptyState.querySelector(".empty-sub").textContent = currentTab === "inbox"
            ? "No letters in your inbox yet."
            : "You haven't dispatched any letters yet.";
        return;
    }

    emptyState.style.display = "none";

    lettersData.forEach((letter) => {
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

        const canDelete = currentUser && letter.senderUid === currentUser.uid;
        const deleteBtnHTML = canDelete
            ? `<button class="delete-letter-btn" data-id="${letter.id}" title="Discard Letter">Discard</button>`
            : "";

        article.innerHTML = `
            <div class="letter-meta">
                <span class="recipient">From: <strong>${letter.sender}</strong> → To: <strong>${letter.recipient}</strong></span>
                <div class="meta-right">
                    <span class="date">${letter.date}</span>
                    ${deleteBtnHTML}
                </div>
            </div>
            ${photoHTML}
            <div class="letter-content">
                <p class="salutation">${letter.salutation}</p>
                <p>${(letter.bodyText || "").replace(/\n/g, "<br>")}</p>
                <p class="sign-off">Yours in ink & shadow,<br><em>${letter.sender}</em></p>
            </div>
            <div class="letter-footer">
                <div class="tags">${tagsHTML}</div>
                <div class="wax-stamp" title="Sealed">❦</div>
            </div>
        `;

        lettersFeed.appendChild(article);
    });

    document.querySelectorAll(".delete-letter-btn").forEach(btn => {
        btn.addEventListener("click", async function () {
            const letterId = this.getAttribute("data-id");
            await deleteDoc(doc(db, "letters", letterId));
            await loadLetters();
        });
    });
}

// Convert image file to Data URL (Base64) for Spark (free) tier
function uploadImage(file) {
    if (!file) return Promise.resolve(null);
    return new Promise((resolve, reject) => {
        if (file.size > 700 * 1024) {
            reject(new Error("Please choose an image under 700 KB."));
            return;
        }
        const reader = new FileReader();
        reader.onload = (event) => resolve(event.target.result);
        reader.onerror = () => reject(new Error("Could not read image file."));
        reader.readAsDataURL(file);
    });
}

// Tabs
tabInbox.onclick = async () => {
    currentTab = "inbox";
    tabInbox.className = "primary-btn";
    tabInbox.style.cssText = "width: auto; padding: 8px 18px;";
    tabSent.className = "secondary-btn";
    tabSent.style.cssText = "width: auto; margin-top: 0; padding: 8px 18px; text-decoration: none; border: 1px solid rgba(197,168,128,0.3);";
    await loadLetters();
};

tabSent.onclick = async () => {
    currentTab = "sent";
    tabSent.className = "primary-btn";
    tabSent.style.cssText = "width: auto; padding: 8px 18px;";
    tabInbox.className = "secondary-btn";
    tabInbox.style.cssText = "width: auto; margin-top: 0; padding: 8px 18px; text-decoration: none; border: 1px solid rgba(197,168,128,0.3);";
    await loadLetters();
};

// Modals
composeBtn.onclick = () => {
    if (!currentUser) {
        alert("Please sign in first to compose a letter.");
        authModal.style.display = "flex";
        return;
    }
    composeModal.style.display = "flex";
};
closeCompose.onclick = () => composeModal.style.display = "none";

editProfileBtn.onclick = () => {
    if (!currentUser) {
        alert("Please sign in first to edit your dossier.");
        authModal.style.display = "flex";
        return;
    }
    document.getElementById("editNameInput").value = profileData.name;
    document.getElementById("editRoleInput").value = profileData.role;
    document.getElementById("editBioInput").value = profileData.bio;
    document.getElementById("editTagsInput").value = (profileData.tags || []).join(" ");
    profileModal.style.display = "flex";
};
closeProfile.onclick = () => profileModal.style.display = "none";

openAuthBtn.onclick = () => authModal.style.display = "flex";
closeAuth.onclick = () => authModal.style.display = "none";

window.onclick = (e) => {
    if (e.target === composeModal) composeModal.style.display = "none";
    if (e.target === profileModal) profileModal.style.display = "none";
    if (e.target === authModal) authModal.style.display = "none";
};

// Toggle Sign In / Register
toggleAuthModeBtn.onclick = () => {
    isRegisterMode = !isRegisterMode;
    authTitle.textContent = isRegisterMode ? "Register" : "Sign In";
    authSubmitBtn.textContent = isRegisterMode ? "Register" : "Sign In";
    handleFieldGroup.style.display = isRegisterMode ? "block" : "none";
    toggleAuthModeBtn.textContent = isRegisterMode
        ? "Already have an account? Sign In"
        : "Need an account? Register";
};

// Auth Form Submit
authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("authEmailInput").value.trim();
    const password = document.getElementById("authPasswordInput").value;
    const rawHandle = document.getElementById("authHandleInput").value.trim();

    try {
        if (isRegisterMode) {
            const cleanHandle = normalizeHandle(rawHandle) || ("@" + email.split("@")[0].toLowerCase());
            const cred = await createUserWithEmailAndPassword(auth, email, password);
            await setDoc(doc(db, "users", cred.user.uid), {
                ...defaultProfile,
                name: cleanHandle,
                email
            });
        } else {
            await signInWithEmailAndPassword(auth, email, password);
        }
        authForm.reset();
        authModal.style.display = "none";
    } catch (err) {
        alert("Authentication failed: " + err.message);
    }
});

// Sign Out
logoutBtn.onclick = async () => {
    await signOut(auth);
};

// Save Profile Dossier
document.getElementById("profileForm").addEventListener("submit", async function (e) {
    e.preventDefault();
    if (!currentUser) return;

    const submitBtn = this.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = "Saving...";

    try {
        const rawTags = document.getElementById("editTagsInput").value.trim();
        const parsedTags = rawTags
            ? rawTags.split(/[\s,]+/).filter(Boolean).map(t => t.startsWith("#") ? t : "#" + t)
            : [];

        const avatarFile = document.getElementById("editAvatarInput").files[0];
        const uploadedAvatarUrl = avatarFile ? await uploadImage(avatarFile) : null;

        const updated = {
            avatar: uploadedAvatarUrl || profileData.avatar,
            name: normalizeHandle(document.getElementById("editNameInput").value) || profileData.name,
            role: document.getElementById("editRoleInput").value.trim(),
            bio: document.getElementById("editBioInput").value.trim(),
            tags: parsedTags
        };

        await setDoc(doc(db, "users", currentUser.uid), updated, { merge: true });
        profileData = { ...profileData, ...updated };
        renderProfile();
        await loadLetters();
        profileModal.style.display = "none";
        document.getElementById("editAvatarInput").value = "";
    } catch (err) {
        alert("Failed to save dossier: " + err.message);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Save Dossier";
    }
});

// Dispatch New Letter
document.getElementById("letterForm").addEventListener("submit", async function (e) {
    e.preventDefault();
    if (!currentUser) return;

    const submitBtn = this.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = "Sealing...";

    try {
        const recipientRaw = document.getElementById("recipientInput").value.trim();
        const recipient = recipientRaw.startsWith("@") ? recipientRaw : "@" + recipientRaw;
        const recipientHandle = normalizeHandle(recipientRaw);
        const salutation = document.getElementById("salutationInput").value.trim();
        const caption = document.getElementById("captionInput").value.trim();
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

        const imageFile = document.getElementById("imageUpload").files[0];
        const imageUrl = imageFile ? await uploadImage(imageFile) : null;

        await addDoc(collection(db, "letters"), {
            sender: profileData.name,
            senderHandle: normalizeHandle(profileData.name),
            senderUid: currentUser.uid,
            recipient,
            recipientHandle,
            salutation,
            caption,
            bodyText,
            date: today,
            createdAt: Date.now(),
            imageUrl,
            tags: parsedLetterTags
        });

        document.getElementById("letterForm").reset();
        composeModal.style.display = "none";
        await loadLetters();
    } catch (err) {
        alert("Failed to dispatch letter: " + err.message);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Wax Seal & Dispatch ✒";
    }
});

// Auth Listener
onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    if (user) {
        openAuthBtn.style.display = "none";
        logoutBtn.style.display = "inline-block";
        await loadUserProfile(user);
        authStatus.textContent = `Signed in as ${profileData.name}`;
        await loadLetters();
    } else {
        openAuthBtn.style.display = "block";
        logoutBtn.style.display = "none";
        authStatus.textContent = "Not signed in";
        await loadUserProfile(null);
        await loadLetters();
    }
});
