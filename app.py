
from flask import Flask, render_template, request, jsonify
import google.generativeai as genai
import os
from dotenv import load_dotenv

app = Flask(__name__)

load_dotenv()
genai.configure(api_key=os.getenv("GOOGLE_API_KEY"))

model = genai.GenerativeModel("gemini-flash-lite-latest")

VALID_LANGUAGES = [
    "english", "hindi", "kannada", "tamil", "telugu",
    "malayalam", "marathi", "bengali", "gujarati", "punjabi",
    "french", "spanish", "german", "chinese", "japanese",
    "arabic", "russian", "korean", "hinglish", "kanglish"
]


def is_valid_language(lang):
    return lang.lower() in VALID_LANGUAGES



def format_output(text, para, lines):

    # Split generated text into sentences
    sentences = [
        sentence.strip()
        for sentence in text.replace("\n", " ").split(".")
        if sentence.strip()
    ]

    formatted = []
    idx = 0

    for p in range(para):

        paragraph = []

        for l in range(lines):

            if idx < len(sentences):
                sentence = sentences[idx]

                if not sentence.endswith((".", "!", "?")):
                    sentence += "."

                paragraph.append(sentence)
                idx += 1

        if paragraph:
            formatted.append("\n".join(paragraph))

    return "\n\n".join(formatted)



@app.route("/")
def index():
    return render_template("index.html")


@app.route("/generate", methods=["POST"])
def generate():
    try:
        data = request.get_json(silent=True) or {}

        text = data.get("text", "").strip()
        lang = data.get("lang", "").strip().lower()
        diff = data.get("diff", "").strip().lower()
        board = data.get("board", "").strip()

        try:
            grade = int(data.get("grade", 0))
            para = int(data.get("para", 0))
            lines = int(data.get("lines", 0))
        except (ValueError, TypeError):
            return jsonify({
                "success": False,
                "response": "Please enter valid numbers."
            }), 400

        if not text:
            return jsonify({
                "success": False,
                "response": "Topic cannot be empty!"
            }), 400

        if not is_valid_language(lang):
            return jsonify({
                "success": False,
                "response": "Invalid language selected!"
            }), 400

        if diff not in ["easy", "medium", "hard"]:
            return jsonify({
                "success": False,
                "response": "Difficulty must be Easy, Medium or Hard."
            }), 400

        if board not in ["CBSE", "STATE", "NCERT"]:
            return jsonify({
                "success": False,
                "response": "Invalid board selection!"
            }), 400

        if grade < 1 or grade > 10:
            return jsonify({
                "success": False,
                "response": "Grade must be between 1 and 10."
            }), 400

        if para < 1 or para > 10:
            return jsonify({
                "success": False,
                "response": "Paragraphs must be between 1 and 10."
            }), 400

        if lines < 1 or lines > 10:
            return jsonify({
                "success": False,
                "response": "Lines must be between 1 and 10."
            }), 400

        if lang == "kanglish":
            lang_instruction = "Use Kannada + English mix (Kanglish)."
        elif lang == "hinglish":
            lang_instruction = "Use Hindi + English mix (Hinglish)."
        else:
            lang_instruction = f"Use language: {lang}"

        
        prompt = f"""
            You are an educational assistant.

            Topic: {text}

            STRICT FORMATTING REQUIREMENTS:
            - Generate exactly {para} paragraphs.
            - Each paragraph must contain exactly {lines} sentences.
            - Put each sentence on a separate line.
            - Do not combine multiple sentences on one line.
            - Do not add headings, introductions or conclusions.
            - Do not number the paragraphs or sentences.
            - Do not repeat information.
            - Complete all requested paragraphs and sentences.

            {lang_instruction}

            Grade: {grade}
            Difficulty: {diff}
            Board: {board}

            Return only the requested educational content.
            """


        ai_response = model.generate_content(prompt)
        raw_output = ai_response.text if ai_response else "No response"

        response = format_output(raw_output, para, lines)

        return jsonify({
            "success": True,
            "response": response
        })

    except Exception as e:
        return jsonify({
            "success": False,
            "response": f"Error: {str(e)}"
        }), 500


if __name__ == "__main__":
    app.run(debug=True)
