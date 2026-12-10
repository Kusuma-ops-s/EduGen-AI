
let generatedText = "";
let isSpeaking = false;
let typingTimer = null;

window.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("generate-form");
    const generateButton = document.getElementById("generate-button");

    const outputDiv = document.getElementById("typed-output");
    const placeholder = document.getElementById("output-placeholder");
    const outputStatus = document.getElementById("output-status");

    const speakButton = document.getElementById("speak-button");

    // Get selected speech language
    function getSpeechLanguage() {

        const languageSelect = document.querySelector('select[name="lang"]');

        const selectedLanguage = languageSelect.value.toLowerCase();

        const languageCodes = {
            english: "en-IN",
            hindi: "hi-IN",
            kannada: "kn-IN",
            tamil: "ta-IN",
            telugu: "te-IN",
            malayalam: "ml-IN",
            marathi: "mr-IN",
            bengali: "bn-IN",
            gujarati: "gu-IN",
            punjabi: "pa-IN",
            french: "fr-FR",
            spanish: "es-ES",
            german: "de-DE",
            chinese: "zh-CN",
            japanese: "ja-JP",
            arabic: "ar-SA",
            russian: "ru-RU",
            korean: "ko-KR",
            hinglish: "hi-IN",
            kanglish: "kn-IN"
        };

        return languageCodes[selectedLanguage] || "en-IN";
    }

    // Typing animation
    function typeText() {

        clearTimeout(typingTimer);

        outputDiv.textContent = "";

        let index = 0;

        function type() {

            if (index < generatedText.length) {

                outputDiv.textContent += generatedText[index];

                index++;

                typingTimer = setTimeout(type, 12);
            }
        }

        type();
    }

    // Generate without reloading the page
    form.addEventListener("submit", async function (event) {

        event.preventDefault();

        // Stop previous speech
        if (window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
        }

        isSpeaking = false;
        speakButton.textContent = "🔊 Speak / Stop";
        speakButton.disabled = true;

        // Stop previous typing animation
        clearTimeout(typingTimer);

        generatedText = "";
        outputDiv.textContent = "";
        placeholder.style.display = "none";

        outputStatus.textContent = "Generating content...";

        generateButton.disabled = true;
        generateButton.textContent = "Generating...";

        // Loading animation
        outputDiv.innerHTML = `
            <div class="loading-message">
                <div class="loader"></div>
                <p>EduGen AI is preparing your content...</p>
                <span>Please wait a moment.</span>
            </div>
        `;

        const formData = new FormData(form);

        const data = Object.fromEntries(formData.entries());

        try {

            const response = await fetch("/generate", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.response || "Something went wrong.");
            }

            generatedText = result.response;

            outputDiv.textContent = "";

            outputStatus.textContent = "Content generated successfully";

            speakButton.disabled = false;

            // Start typing animation
            typeText();

        } catch (error) {

            generatedText = "";

            outputDiv.textContent = error.message;

            outputStatus.textContent = "Generation failed";

            speakButton.disabled = true;

            console.error("Generation error:", error);

        } finally {

            generateButton.disabled = false;
            generateButton.textContent = "Generate Content";
        }
    });

    // Speak / Stop functionality
    speakButton.addEventListener("click", function () {

        if (isSpeaking) {

            window.speechSynthesis.cancel();

            isSpeaking = false;

            speakButton.textContent = "🔊 Speak / Stop";

            return;
        }

        if (!generatedText.trim()) {
            return;
        }

        const speech = new SpeechSynthesisUtterance(generatedText);

        speech.lang = getSpeechLanguage();
        speech.rate = 1;
        speech.pitch = 1;

        speech.onstart = function () {

            isSpeaking = true;

            speakButton.textContent = "⏹ Stop";
        };

        speech.onend = function () {

            isSpeaking = false;

            speakButton.textContent = "🔊 Speak / Stop";
        };

        speech.onerror = function (event) {

            if (event.error !== "interrupted" &&
                event.error !== "canceled") {

                console.error("Speech error:", event.error);
            }

            isSpeaking = false;

            speakButton.textContent = "🔊 Speak / Stop";
        };

        window.speechSynthesis.speak(speech);
    });

});
