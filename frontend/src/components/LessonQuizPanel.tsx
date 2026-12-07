import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  RotateCcw,
  XCircle,
} from "lucide-react";
import type { LessonItem, QuizQuestionItem } from "../types";

interface LessonQuizPanelProps {
  lesson: LessonItem;
  savedScore: number | null | undefined;
  isSaving: boolean;
  onSubmitQuiz: (answers: number[]) => Promise<void>;
}

export function LessonQuizPanel({
  lesson,
  savedScore,
  isSaving,
  onSubmitQuiz,
}: LessonQuizPanelProps) {
  const questions: QuizQuestionItem[] =
    lesson.quiz_questions && lesson.quiz_questions.length > 0
      ? lesson.quiz_questions
      : [
          {
            question: lesson.quiz_question,
            options: lesson.quiz_options,
            correct_index: lesson.quiz_correct_index,
            explanation: "Core checkpoint concept for this lesson.",
          },
        ];

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Array<number | null>>(() =>
    questions.map(() => null)
  );
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setCurrentIdx(0);
    setAnswers(questions.map(() => null));
    setSubmitted(false);
  }, [lesson.id, questions.length]);

  const currentQuestion = questions[currentIdx];
  const answeredCount = answers.filter((a) => a !== null).length;
  const allAnswered = answeredCount === questions.length;

  const correctCount = questions.reduce(
    (sum, q, idx) => (answers[idx] === q.correct_index ? sum + 1 : sum),
    0
  );
  const localScorePct = Math.round((correctCount / Math.max(1, questions.length)) * 100);

  const handleSelectOption = (optionIdx: number) => {
    if (submitted) return;
    setAnswers((prev) => {
      const next = [...prev];
      next[currentIdx] = optionIdx;
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!allAnswered) return;
    const numericAnswers = answers.map((a) => a ?? 0);
    await onSubmitQuiz(numericAnswers);
    setSubmitted(true);
  };

  const handleRetake = () => {
    setAnswers(questions.map(() => null));
    setCurrentIdx(0);
    setSubmitted(false);
  };

  return (
    <div className="rounded-xl bg-[#121A0B] border border-[#2E3D1B]/80 p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#9DBB5E]" />
            Lesson Assessment ({questions.length} Questions)
          </h3>
          <div className="text-xs text-slate-400 mt-0.5">
            {submitted
              ? `Result: ${correctCount} / ${questions.length} correct (${localScorePct}%)`
              : `${answeredCount} of ${questions.length} answered`}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {savedScore !== null && savedScore !== undefined && (
            <span
              className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                savedScore >= 75
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-amber-500/15 text-amber-300"
              }`}
            >
              Saved Score: {savedScore}%
            </span>
          )}
          {submitted && (
            <button
              type="button"
              onClick={handleRetake}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#1B2610] hover:bg-[#3A4A22] border border-[#2E3D1B] text-xs text-[#D4E3AE] transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              Retake
            </button>
          )}
        </div>
      </div>

      {/* Question Pill Stepper */}
      <div className="flex flex-wrap items-center gap-2">
        {questions.map((q, idx) => {
          const isCurrent = idx === currentIdx;
          const isAnswered = answers[idx] !== null;
          const isCorrect = submitted && answers[idx] === q.correct_index;
          const isWrong = submitted && answers[idx] !== q.correct_index;

          return (
            <button
              key={q.question}
              type="button"
              onClick={() => setCurrentIdx(idx)}
              className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                isCurrent
                  ? "bg-[#6B8A3A] text-slate-950 border-[#9DBB5E] font-semibold"
                  : isCorrect
                  ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                  : isWrong
                  ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                  : isAnswered
                  ? "bg-[#3A4A22]/60 text-[#D4E3AE] border-[#6B8A3A]/40"
                  : "bg-[#0A0E06] text-slate-400 border-[#2E3D1B] hover:text-white"
              }`}
            >
              Q{idx + 1}
            </button>
          );
        })}
      </div>

      {/* Current Question Body */}
      <div className="space-y-3">
        <p className="text-sm font-medium text-slate-100">
          {currentIdx + 1}. {currentQuestion.question}
        </p>

        <div className="space-y-2">
          {currentQuestion.options.map((option, optIdx) => {
            const isSelected = answers[currentIdx] === optIdx;
            const isCorrectOpt = optIdx === currentQuestion.correct_index;

            let styleClass =
              "bg-[#0A0E06]/80 border-[#2E3D1B] text-slate-300 hover:border-[#3A4A22]";
            if (submitted) {
              if (isCorrectOpt) {
                styleClass = "bg-emerald-500/15 border-emerald-500/40 text-emerald-200";
              } else if (isSelected && !isCorrectOpt) {
                styleClass = "bg-rose-500/15 border-rose-500/40 text-rose-200";
              }
            } else if (isSelected) {
              styleClass = "bg-[#6B8A3A]/15 border-[#6B8A3A]/50 text-white";
            }

            return (
              <label
                key={option}
                className={`flex items-center justify-between gap-3 p-3 rounded-lg border text-sm transition-colors ${
                  submitted ? "cursor-default" : "cursor-pointer"
                } ${styleClass}`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name={`quiz-${lesson.id}-${currentIdx}`}
                    checked={isSelected}
                    disabled={submitted}
                    onChange={() => handleSelectOption(optIdx)}
                    className="accent-[#6B8A3A]"
                  />
                  <span>{option}</span>
                </div>
                {submitted && isCorrectOpt && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                {submitted && isSelected && !isCorrectOpt && (
                  <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
              </label>
            );
          })}
        </div>

        {/* Instant Explanation after Submission */}
        {submitted && (
          <div className="p-3.5 rounded-lg bg-[#0A0E06] border border-[#2E3D1B] text-xs text-[#D4E3AE]">
            <span className="font-semibold text-[#9DBB5E]">Explanation: </span>
            {currentQuestion.explanation}
          </div>
        )}
      </div>

      {/* Footer Navigation + Submit */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#2E3D1B]/70">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1B2610] hover:bg-[#3A4A22] text-xs text-slate-200 disabled:opacity-40"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Previous
          </button>
          <button
            type="button"
            disabled={currentIdx >= questions.length - 1}
            onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1B2610] hover:bg-[#3A4A22] text-xs text-slate-200 disabled:opacity-40"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {!submitted && (
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={!allAnswered || isSaving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#6B8A3A] hover:bg-[#7CA044] text-slate-950 text-xs font-semibold transition-colors disabled:opacity-50"
          >
            {isSaving
              ? "Submitting..."
              : allAnswered
              ? "Submit & Complete Lesson"
              : `Answer all ${questions.length} questions (${answeredCount}/${questions.length})`}
          </button>
        )}
      </div>
    </div>
  );
}
