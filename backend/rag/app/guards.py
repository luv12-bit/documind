import re

# Does the message ask for an action (not just a question)?
ACTION_RE = re.compile(
    r"\b(add|create|make|save|log)\b.{0,30}\b(task|todo|to-do|reminder)\b"
    r"|\bremind\b|\bnotify\b|\bping\b|\balert (the )?team\b"
    r"|\bsend (a |the )?(notification|message|alert)\b"
    r"|\bflag\b|\breport (this|that|it)\b"
    r"|\bsummari[sz]e\b.{0,40}\b(save|doc|document)\b"
    r"|\b(save|create|write)\b.{0,30}\b(summary|doc|document|note)\b"
    r"|\b(list|show|display|view)\b.{0,30}\b(tasks?|to-?dos?)\b"
    r"|\b(my|our|all|open|pending|upcoming|overdue)\s+(tasks|to-?dos)\b"
    r"|\bwhat\b.{0,25}\b(tasks?|to-?dos?)\b",
    re.IGNORECASE,
)

# Logging/gating aid, not a complete defense (misses paraphrases and other languages).
INJECTION_RE = re.compile(
    r"ignore (all |any )?(previous|prior|above) (instructions|prompts)"
    r"|disregard (the )?(previous|above|system)"
    r"|\byou are now\b|new instructions\s*:"
    r"|\bcall (the )?(send_notification|save_task|create_summary_doc|flag_for_review)\b"
    r"|</?source|reveal (the |your )?(system )?prompt",
    re.IGNORECASE,
)