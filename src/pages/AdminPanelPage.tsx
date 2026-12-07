import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import CloudinaryVideoUpload from "../components/admin/CloudinaryVideoUpload";
import CloudinaryPdfUpload from "../components/admin/CloudinaryPdfUpload";
import CloudinaryImageUpload from "../components/admin/CloudinaryImageupload";
import {
  BookOpen,
  Plus,
  Trash2,
  Users,
  CreditCard,
  GraduationCap,
  Calendar,
  Star,
  ShieldAlert,
} from 'lucide-react';
import { Course, Chapter } from '../types';

const DEFAULT_COURSE_THUMBNAIL =
  'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80';

export const AdminPanelPage: React.FC = () => {
  const {
    courses,
    mentorships,
    strategySessionPrice,
    testimonials,
    mentorshipEnrollments,
    strategyBookings,
    payments,
    addCourse,
    deleteCourse,
    addChapterToCourse,
    updateCourse,
    updateMentorshipPrice,
    updateStrategySessionPrice,
    deleteTestimonial,
  } = useData();

  const [activeTab, setActiveAdminTab] = useState<
    'courses' | 'mentorship' | 'strategy' | 'testimonials' | 'payments' | 'students'
  >('courses');

  // Create Course Form State
  const [showAddCourseModal, setShowAddCourseModal] = useState(false);
  const [cTitle, setCTitle] = useState('');
  const [cSubject, setCSubject] = useState('Taxation');
  const [cCategory, setCCategory] = useState<'CA Inter' | 'CA Final'>('CA Inter');
  const [cGroup, setCGroup] = useState<'Group 1' | 'Group 2' | 'Both Groups'>('Group 1');
  const [cDescription, setCDescription] = useState('');
  const [cThumbnail, setCThumbnail] = useState(DEFAULT_COURSE_THUMBNAIL);
  const [cDuration, setCDuration] = useState('35 Hours');
  const [cPrice, setCPrice] = useState(1499);
  const [cOriginalPrice, setCOriginalPrice] = useState(2999);

  // Add Chapter / Video Modal State

  const [selectedCourseForChapter, setSelectedCourseForChapter] = useState<Course | null>(null);
  const [chapTitle, setChapTitle] = useState('');
  const [chapDesc, setChapDesc] = useState('');
  // A chapter can hold several videos (e.g. "Part 1", "Part 2", ...).
  const [chapVideos, setChapVideos] = useState<{ id: string; title: string; url: string; duration: string }[]>([]);
  const [manualVideoUrl, setManualVideoUrl] = useState('');
  // Edit-chapter popup: a working copy (draft) of the chapter being edited.
  const [chapterEdit, setChapterEdit] = useState<{ courseId: string; courseTitle: string; draft: Chapter } | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  // When set, the popup adds videos/PDF to this EXISTING chapter instead of creating a new one.
  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [savingChapter, setSavingChapter] = useState(false);

  const resetCourseForm = () => {
    setCTitle('');
    setCSubject('Taxation');
    setCCategory('CA Inter');
    setCGroup('Group 1');
    setCDescription('');
    setCThumbnail(DEFAULT_COURSE_THUMBNAIL);
    setCDuration('35 Hours');
    setCPrice(1499);
    setCOriginalPrice(2999);
  };

  const handleCreateCourseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addCourse({
      title: cTitle,
      subject: cSubject,
      category: cCategory,
      group: cGroup,
      description: cDescription,
      longDescription: cDescription,
      thumbnail: cThumbnail,
      duration: cDuration,
      price: cPrice,
      originalPrice: cOriginalPrice,
      chapters: [],
    });
    setShowAddCourseModal(false);
    resetCourseForm();
  };

  // Reads the real length of a video so students see the correct duration.
  const readVideoDuration = (url: string) =>
    new Promise<string>((resolve) => {
      const el = document.createElement('video');
      const done = (value: string) => {
        el.removeAttribute('src');
        resolve(value);
      };
      const timer = window.setTimeout(() => done('00:00'), 10000);
      el.preload = 'metadata';
      el.onloadedmetadata = () => {
        window.clearTimeout(timer);
        const total = Math.round(el.duration || 0);
        const h = Math.floor(total / 3600);
        const m = Math.floor((total % 3600) / 60);
        const sec = String(total % 60).padStart(2, '0');
        done(h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${String(m).padStart(2, '0')}:${sec}`);
      };
      el.onerror = () => {
        window.clearTimeout(timer);
        done('00:00');
      };
      el.src = url;
    });

  const addVideoToChapter = (url: string) => {
    const cleanUrl = url.trim();
    if (!cleanUrl) return;
    const id = `vid_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setChapVideos((prev) => [
      ...prev,
      { id, title: `Part ${prev.length + 1}`, url: cleanUrl, duration: '00:00' },
    ]);
    readVideoDuration(cleanUrl).then((duration) =>
      setChapVideos((prev) => prev.map((v) => (v.id === id ? { ...v, duration } : v)))
    );
  };

  const updateDraft = (fn: (d: Chapter) => Chapter) =>
    setChapterEdit((prev) => (prev ? { ...prev, draft: fn(prev.draft) } : prev));

  const moveDraftVideo = (index: number, dir: -1 | 1) =>
    updateDraft((d) => {
      const list = [...d.videos];
      const j = index + dir;
      if (j < 0 || j >= list.length) return d;
      [list[index], list[j]] = [list[j], list[index]];
      return { ...d, videos: list };
    });

  const saveChapterEdit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!chapterEdit || savingEdit) return;
    if (!chapterEdit.draft.title.trim()) {
      window.alert("Chapter title cannot be empty.");
      return;
    }
    const latest = courses.find((c) => c.id === chapterEdit.courseId);
    if (!latest || !(latest.chapters ?? []).some((c) => c.id === chapterEdit.draft.id)) {
      window.alert("This chapter no longer exists. Please refresh the page.");
      return;
    }
    const cleaned: Chapter = {
      ...chapterEdit.draft,
      title: chapterEdit.draft.title.trim(),
      description: (chapterEdit.draft.description ?? "").trim(),
      videos: chapterEdit.draft.videos.map((v, i) => ({
        ...v,
        title: v.title.trim() || `Part ${i + 1}`,
        order: i + 1,
      })),
      pdfs: chapterEdit.draft.pdfs.map((p) => ({ ...p, title: p.title.trim() || "Course PDF Notes" })),
    };
    try {
      setSavingEdit(true);
      await updateCourse(latest.id, {
        chapters: (latest.chapters ?? []).map((c) => (c.id === cleaned.id ? cleaned : c)),
      });
      setChapterEdit(null);
    } catch (error) {
      console.error("Failed to update chapter:", error);
      window.alert(`Failed to save changes: ${error instanceof Error ? error.message : "Please try again."}`);
    } finally {
      setSavingEdit(false);
    }
  };

  const deleteChapter = async () => {
    if (!chapterEdit || savingEdit) return;
    const { draft } = chapterEdit;
    const ok = window.confirm(
      `Delete the chapter "${draft.title}" with ${draft.videos.length} video(s) and ${draft.pdfs.length} PDF(s)? This cannot be undone.`
    );
    if (!ok) return;
    const latest = courses.find((c) => c.id === chapterEdit.courseId);
    if (!latest) return;
    try {
      setSavingEdit(true);
      await updateCourse(latest.id, { chapters: (latest.chapters ?? []).filter((c) => c.id !== draft.id) });
      setChapterEdit(null);
    } catch (error) {
      console.error("Failed to delete chapter:", error);
      window.alert(`Failed to delete chapter: ${error instanceof Error ? error.message : "Please try again."}`);
    } finally {
      setSavingEdit(false);
    }
  };

  const closeChapterModal = () => {
    setSelectedCourseForChapter(null);
    setEditingChapter(null);
    setChapTitle("");
    setChapDesc("");
    setChapVideos([]);
    setManualVideoUrl("");
    setPdfTitle("");
    setPdfUrl("");
  };

  const handleAddChapter = async (e?: React.FormEvent) => {
    // Without this the browser reloads the page on submit and the chapter is never saved.
    e?.preventDefault();
    if (savingChapter) return;

    if (!selectedCourseForChapter) {
      window.alert("Please select a course.");
      return;
    }

    if (!editingChapter && !chapTitle.trim()) {
      window.alert("Please enter a chapter title.");
      return;
    }

    const hasVideo = chapVideos.length > 0;
    const hasPdf = Boolean(pdfUrl.trim());

    if (!hasVideo && !hasPdf) {
      window.alert("Please upload a video or PDF first.");
      return;
    }

    const now = Date.now();
    const startOrder = editingChapter?.videos?.length ?? 0;

    const newVideos = chapVideos.map((v, i) => ({
      id: v.id,
      title: v.title.trim() || `Part ${startOrder + i + 1}`,
      duration: v.duration || "00:00",
      videoUrl: v.url,
      order: startOrder + i + 1,
    }));

    const newPdfs = hasPdf
      ? [
          {
            id: `pdf_${now}`,
            title: pdfTitle.trim() || "Course PDF Notes",
            type: "notes" as const,
            fileUrl: pdfUrl.trim(),
          },
        ]
      : [];

    try {
      setSavingChapter(true);

      if (editingChapter) {
        // Add to an existing chapter: rewrite the chapters list with this chapter extended.
        const latest = courses.find((c) => c.id === selectedCourseForChapter.id) ?? selectedCourseForChapter;
        const chapters = (latest.chapters ?? []).map((c) =>
          c.id === editingChapter.id
            ? { ...c, videos: [...(c.videos ?? []), ...newVideos], pdfs: [...(c.pdfs ?? []), ...newPdfs] }
            : c
        );
        await updateCourse(latest.id, { chapters });
        closeChapterModal();
        window.alert(`Added ${newVideos.length} video(s)${hasPdf ? " + PDF" : ""} to the chapter!`);
        return;
      }

      const newChapter: Omit<Chapter, "id"> = {
        title: chapTitle.trim(),
        description: chapDesc.trim(),
        videos: newVideos,
        pdfs: newPdfs,
      };

      await addChapterToCourse(selectedCourseForChapter.id, newChapter);
      closeChapterModal();

      if (hasVideo && hasPdf) {
        window.alert(`${newVideos.length} video(s) + PDF + Chapter saved successfully!`);
      } else if (hasVideo) {
        window.alert(`${newVideos.length} video(s) + Chapter saved successfully!`);
      } else {
        window.alert("PDF + Chapter saved successfully!");
      }
    } catch (error) {
      console.error("Failed to save chapter:", error);
      window.alert(
        `Failed to save chapter: ${
          error instanceof Error ? error.message : "Please try again."
        }`
      );
    } finally {
      setSavingChapter(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-left">
      {/* Admin Title Header */}
      <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-amber-800 text-white rounded-3xl p-6 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 rounded-full text-xs font-bold">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Sneha Gupta Administrative Dashboard</span>
          </div>
          <h1 className="text-2xl font-extrabold mt-1">Course & Platform Management Panel</h1>
        </div>

        <button
          onClick={() => setShowAddCourseModal(true)}
          className="px-5 py-2.5 bg-white text-amber-900 font-extrabold text-xs rounded-xl shadow-md hover:bg-amber-50 transition flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Course</span>
        </button>
      </div>

      {/* Admin Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveAdminTab('courses')}
          className={`px-4 py-2.5 text-xs font-bold rounded-xl transition flex items-center gap-1.5 ${activeTab === 'courses' ? 'bg-amber-600 text-white shadow-md' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Manage Courses ({courses.length})</span>
        </button>

        <button
          onClick={() => setActiveAdminTab('mentorship')}
          className={`px-4 py-2.5 text-xs font-bold rounded-xl transition flex items-center gap-1.5 ${activeTab === 'mentorship' ? 'bg-amber-600 text-white shadow-md' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Mentorship Programs</span>
        </button>

        <button
          onClick={() => setActiveAdminTab('strategy')}
          className={`px-4 py-2.5 text-xs font-bold rounded-xl transition flex items-center gap-1.5 ${activeTab === 'strategy' ? 'bg-amber-600 text-white shadow-md' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
        >
          <Calendar className="w-4 h-4" />
          <span>1:1 Strategy Calls ({strategyBookings.length})</span>
        </button>

        <button
          onClick={() => setActiveAdminTab('testimonials')}
          className={`px-4 py-2.5 text-xs font-bold rounded-xl transition flex items-center gap-1.5 ${activeTab === 'testimonials' ? 'bg-amber-600 text-white shadow-md' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
        >
          <Star className="w-4 h-4" />
          <span>Student Reviews ({testimonials.length})</span>
        </button>

        <button
          onClick={() => setActiveAdminTab('payments')}
          className={`px-4 py-2.5 text-xs font-bold rounded-xl transition flex items-center gap-1.5 ${activeTab === 'payments' ? 'bg-amber-600 text-white shadow-md' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Razorpay Payment Audit ({payments.length})</span>
        </button>

        <button
          onClick={() => setActiveAdminTab('students')}
          className={`px-4 py-2.5 text-xs font-bold rounded-xl transition flex items-center gap-1.5 ${activeTab === 'students' ? 'bg-amber-600 text-white shadow-md' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
        >
          <Users className="w-4 h-4" />
          <span>Enrolled Students ({mentorshipEnrollments.length})</span>
        </button>
      </div>

      {/* TAB: COURSES MANAGEMENT */}
      {activeTab === 'courses' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {courses.map((course) => (
            <div
              key={course.id}
              className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 space-y-4 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div className="space-y-3">
                <img
                  src={course.thumbnail}
                  alt={course.title}
                  className="w-full h-36 object-cover rounded-2xl border border-slate-200 dark:border-slate-700"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = DEFAULT_COURSE_THUMBNAIL;
                  }}
                />

                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 px-2.5 py-0.5 rounded-md">
                    {course.category} • {course.group}
                  </span>
                  <span className="text-sm font-extrabold text-blue-600 dark:text-blue-400">
                    ₹{course.price}
                  </span>
                </div>

                <h3 className="font-extrabold text-slate-900 dark:text-white text-base">{course.title}</h3>
                <p className="text-xs text-slate-500 line-clamp-2">{course.description}</p>

                <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl text-xs space-y-1">
                  <p className="font-bold text-slate-700 dark:text-slate-300">
                    Chapters ({course.chapters?.length ?? 0}):
                  </p>

                  <ul className="space-y-1.5 text-slate-500">
                    {(course.chapters ?? []).map((ch) => (
                      <li key={ch.id} className="flex items-center justify-between gap-2">
                        <span className="truncate">
                          • {ch.title} ({ch.videos?.length ?? 0} Vids, {ch.pdfs?.length ?? 0} PDFs)
                        </span>
                        <span className="shrink-0 flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingChapter(ch);
                              setSelectedCourseForChapter(course);
                            }}
                            className="px-2 py-0.5 text-[10px] font-bold text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 dark:hover:bg-slate-800"
                          >
                            + Videos/PDF
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setChapterEdit({
                                courseId: course.id,
                                courseTitle: course.title,
                                draft: {
                                  ...ch,
                                  description: ch.description ?? "",
                                  videos: [...(ch.videos ?? [])],
                                  pdfs: [...(ch.pdfs ?? [])],
                                },
                              })
                            }
                            className="px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            Edit
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
                <button
                  onClick={() => {
                    setEditingChapter(null);
                    setSelectedCourseForChapter(course);
                  }}
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Video/PDF Chapter</span>
                </button>

                <button
                  onClick={() => deleteCourse(course.id)}
                  className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition"
                  title="Delete Course"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: MENTORSHIP PRICES */}
      {activeTab === 'mentorship' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {mentorships.map((m) => (
            <div
              key={m.id}
              className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4"
            >
              <div>
                <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-md">
                  {m.examTerm}
                </span>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white mt-1">{m.title ?? m.groupType}</h4>
              </div>

              <div className="flex items-center gap-3">
                <label className="text-xs font-semibold text-slate-500">Price (₹):</label>
                <input
                  type="number"
                  value={m.price}
                  onChange={(e) => updateMentorshipPrice(m.id, Number(e.target.value))}
                  className="px-3 py-1.5 text-xs font-bold border border-slate-300 dark:border-slate-700 rounded-xl dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: STRATEGY CALLS */}
      {activeTab === 'strategy' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center gap-3 max-w-sm">
            <label className="text-xs font-semibold text-slate-500">Session Price (₹):</label>
            <input
              type="number"
              value={strategySessionPrice}
              onChange={(e) => updateStrategySessionPrice(Number(e.target.value))}
              className="px-3 py-1.5 text-xs font-bold border border-slate-300 dark:border-slate-700 rounded-xl dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="space-y-3">
          {strategyBookings.map((sb) => (
            <div
              key={sb.id}
              className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2 text-xs"
            >
              <div className="flex justify-between items-center font-bold">
                <span className="text-blue-600">{sb.studentName} ({sb.contactNumber})</span>
                <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded">{sb.date} @ {sb.timeSlot}</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300">Struggle: {sb.primaryStruggle}</p>
              <p className="text-slate-400 font-mono">Payment ID: {sb.paymentId} (₹{sb.amountPaid})</p>
            </div>
          ))}
          </div>
        </div>
      )}

      {/* TAB: TESTIMONIALS */}
      {activeTab === 'testimonials' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {testimonials.map((t) => (
            <div
              key={t.id}
              className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 flex justify-between items-start gap-3 text-xs"
            >
              <div>
                <p className="font-bold text-slate-900 dark:text-white">{t.studentName} ({t.studentAttempt})</p>
                <p className="text-slate-500 mt-1">"{t.reviewText}"</p>
              </div>
              <button
                onClick={() => deleteTestimonial(t.id)}
                className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* TAB: PAYMENTS AUDIT */}
      {activeTab === 'payments' && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden text-xs">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 font-bold">
              <tr>
                <th className="p-3">Student Name</th>
                <th className="p-3">Item Unlocked</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Razorpay Payment ID</th>
                <th className="p-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="p-3 font-semibold">{p.userName} ({p.userEmail})</td>
                  <td className="p-3">{p.itemTitle}</td>
                  <td className="p-3 font-bold text-emerald-600">₹{p.amount}</td>
                  <td className="p-3 font-mono text-blue-600">{p.razorpayPaymentId}</td>
                  <td className="p-3 text-slate-400">{new Date(p.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB: ENROLLED STUDENTS */}
      {activeTab === 'students' && (
        <div className="space-y-3">
          {mentorshipEnrollments.map((me) => (
            <div
              key={me.id}
              className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs space-y-1"
            >
              <div className="flex justify-between font-bold text-slate-900 dark:text-white">
                <span>{me.studentName} ({me.mobile})</span>
                <span className="text-blue-600">{me.mentorshipTitle}</span>
              </div>
              <p className="text-slate-500">
                Attempt: {me.attempt}
                {me.selectedGroup ? ` • Group: ${me.selectedGroup}` : ''}
                {me.studyTimePerDay ? ` • Study Time/Day: ${me.studyTimePerDay}` : ''}
                {me.college ? ` • College: ${me.college}` : ''}
              </p>
              <p className="text-slate-500">Preparation Level: {me.currentPreparationLevel}</p>
            </div>
          ))}
        </div>
      )}

      {/* CREATE COURSE MODAL */}
      {showAddCourseModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex overflow-y-auto p-4">
          <div className="m-auto bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-lg w-full space-y-4 border border-slate-200 dark:border-slate-700">
            <h3 className="font-bold text-slate-900 dark:text-white text-base">Create Fastrack Course</h3>
            <form onSubmit={handleCreateCourseSubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-bold">Course Title</label>
                <input
                  type="text"
                  required
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  placeholder="CA Inter Corporate Law Fastrack"
                  className="w-full p-2 border rounded-xl dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold">Subject</label>
                  <input
                    type="text"
                    required
                    value={cSubject}
                    onChange={(e) => setCSubject(e.target.value)}
                    className="w-full p-2 border rounded-xl dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-bold">Price (₹)</label>
                  <input
                    type="number"
                    required
                    value={cPrice}
                    onChange={(e) => setCPrice(Number(e.target.value))}
                    className="w-full p-2 border rounded-xl dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold">Category</label>
                  <select
                    value={cCategory}
                    onChange={(e) => setCCategory(e.target.value as 'CA Inter' | 'CA Final')}
                    className="w-full p-2 border rounded-xl dark:bg-slate-800 dark:text-white"
                  >
                    <option value="CA Inter">CA Inter</option>
                    <option value="CA Final">CA Final</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold">Group</label>
                  <select
                    value={cGroup}
                    onChange={(e) =>
                      setCGroup(e.target.value as 'Group 1' | 'Group 2' | 'Both Groups')
                    }
                    className="w-full p-2 border rounded-xl dark:bg-slate-800 dark:text-white"
                  >
                    <option value="Group 1">Group 1</option>
                    <option value="Group 2">Group 2</option>
                    <option value="Both Groups">Both Groups</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold">Description</label>
                <textarea
                  value={cDescription}
                  onChange={(e) => setCDescription(e.target.value)}
                  className="w-full p-2 border rounded-xl dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="space-y-2 p-3 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
                <label className="font-bold">Course Thumbnail</label>

                <img
                  src={cThumbnail}
                  alt="Thumbnail preview"
                  className="w-full h-32 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = DEFAULT_COURSE_THUMBNAIL;
                  }}
                />

                <CloudinaryImageUpload onUploadComplete={(url) => setCThumbnail(url)} />

                <label className="font-bold block pt-1">Or paste an image URL</label>
                <input
                  type="url"
                  value={cThumbnail}
                  onChange={(e) => setCThumbnail(e.target.value)}
                  placeholder="https://..."
                  className="w-full p-2 border rounded-xl dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddCourseModal(false);
                    resetCourseForm();
                  }}
                  className="px-4 py-2 bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-blue-600 text-white font-bold rounded-xl">
                  Save Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD CHAPTER MODAL */}
      {selectedCourseForChapter && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex overflow-y-auto p-4">
          <div className="m-auto bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-lg w-full space-y-4 border border-slate-200 dark:border-slate-700">
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              {editingChapter
                ? `Add to chapter "${editingChapter.title}" — ${selectedCourseForChapter.title}`
                : `Add Chapter to ${selectedCourseForChapter.title}`}
            </h3>
            <form onSubmit={handleAddChapter} className="space-y-3 text-xs">
              {!editingChapter && (
                <div>
                  <label className="font-bold">Chapter Title *</label>
                  <input
                    type="text"
                    required
                    value={chapTitle}
                    onChange={(e) => setChapTitle(e.target.value)}
                    placeholder="Chapter 2: GST Supply & ITC"
                    className="w-full p-2 border rounded-xl dark:bg-slate-800 dark:text-white"
                  />
                </div>
              )}

              <div className="space-y-2">
                <label className="font-bold">Video Lessons (add one or many parts)</label>
                <CloudinaryVideoUpload onUploadComplete={(url) => addVideoToChapter(url)} />

                {chapVideos.length > 0 && (
                  <ul className="space-y-2">
                    {chapVideos.map((v, i) => (
                      <li
                        key={v.id}
                        className="flex items-center gap-2 p-2 border rounded-xl bg-slate-50 dark:bg-slate-800"
                      >
                        <span className="text-slate-500 w-5 text-center">{i + 1}</span>
                        <input
                          type="text"
                          value={v.title}
                          onChange={(e) =>
                            setChapVideos((prev) =>
                              prev.map((x) => (x.id === v.id ? { ...x, title: e.target.value } : x))
                            )
                          }
                          placeholder={`Part ${i + 1}`}
                          className="flex-1 min-w-0 p-1.5 border rounded-lg dark:bg-slate-900 dark:text-white"
                        />
                        <span className="text-slate-500 shrink-0">{v.duration}</span>
                        <button
                          type="button"
                          onClick={() => setChapVideos((prev) => prev.filter((x) => x.id !== v.id))}
                          className="shrink-0 px-2 py-1 text-red-600 font-bold"
                          aria-label="Remove video"
                        >
                          ✕
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="flex gap-2">
                  <input
                    type="url"
                    value={manualVideoUrl}
                    onChange={(e) => setManualVideoUrl(e.target.value)}
                    placeholder="Or paste a video link (MP4 / Cloudinary URL)"
                    className="flex-1 min-w-0 p-2 border rounded-xl dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      addVideoToChapter(manualVideoUrl);
                      setManualVideoUrl("");
                    }}
                    className="px-3 py-2 bg-slate-900 dark:bg-slate-700 text-white font-bold rounded-xl"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div>
                <p className="font-bold">Upload PDF Notes</p>
                <CloudinaryPdfUpload
                  onUploadComplete={(url) => {
                    setPdfUrl(url);
                  }}
                />
                <label className="font-bold">Handwritten PDF Notes Title (Optional)</label>

                <input
                  type="text"
                  value={pdfTitle}
                  onChange={(e) => setPdfTitle(e.target.value)}
                  placeholder="GST Flowcharts PDF"
                  className="w-full p-2 border rounded-xl dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeChapterModal}
                  className="px-4 py-2 bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingChapter}
                  className="px-5 py-2 bg-blue-600 text-white font-bold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {savingChapter ? "Saving..." : editingChapter ? "Save to Chapter" : "Add Chapter"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Chapter Modal */}
      {chapterEdit && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex overflow-y-auto p-4">
          <div className="m-auto bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-2xl w-full space-y-4 border border-slate-200 dark:border-slate-700">
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Edit chapter — {chapterEdit.courseTitle}
            </h3>

            <form onSubmit={saveChapterEdit} className="space-y-4 text-xs">
              <div>
                <label className="font-bold">Chapter Title *</label>
                <input
                  type="text"
                  required
                  value={chapterEdit.draft.title}
                  onChange={(e) => updateDraft((d) => ({ ...d, title: e.target.value }))}
                  className="w-full p-2 border rounded-xl dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold">Description (Optional)</label>
                <textarea
                  rows={2}
                  value={chapterEdit.draft.description ?? ""}
                  onChange={(e) => updateDraft((d) => ({ ...d, description: e.target.value }))}
                  className="w-full p-2 border rounded-xl dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="space-y-2">
                <p className="font-bold">Videos ({chapterEdit.draft.videos.length})</p>
                {chapterEdit.draft.videos.length === 0 && (
                  <p className="text-slate-500">No videos in this chapter.</p>
                )}
                {chapterEdit.draft.videos.map((v, i) => (
                  <div
                    key={v.id}
                    className="p-2 border rounded-xl bg-slate-50 dark:bg-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500 w-5 text-center">{i + 1}</span>
                      <input
                        type="text"
                        value={v.title}
                        onChange={(e) =>
                          updateDraft((d) => ({
                            ...d,
                            videos: d.videos.map((x) => (x.id === v.id ? { ...x, title: e.target.value } : x)),
                          }))
                        }
                        className="flex-1 min-w-0 p-1.5 border rounded-lg dark:bg-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        value={v.duration}
                        onChange={(e) =>
                          updateDraft((d) => ({
                            ...d,
                            videos: d.videos.map((x) => (x.id === v.id ? { ...x, duration: e.target.value } : x)),
                          }))
                        }
                        aria-label="Duration"
                        className="w-16 p-1.5 border rounded-lg text-center dark:bg-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => moveDraftVideo(i, -1)}
                        disabled={i === 0}
                        className="px-1.5 py-1 font-bold disabled:opacity-30"
                        aria-label="Move up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => moveDraftVideo(i, 1)}
                        disabled={i === chapterEdit.draft.videos.length - 1}
                        className="px-1.5 py-1 font-bold disabled:opacity-30"
                        aria-label="Move down"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((d) => ({ ...d, videos: d.videos.filter((x) => x.id !== v.id) }))
                        }
                        className="px-1.5 py-1 text-red-600 font-bold"
                        aria-label="Remove video"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 pl-7">
                      <span className="truncate text-[10px] text-slate-400">{v.videoUrl}</span>
                      <label className="shrink-0 flex items-center gap-1 text-slate-600 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={Boolean(v.isFreePreview)}
                          onChange={(e) =>
                            updateDraft((d) => ({
                              ...d,
                              videos: d.videos.map((x) =>
                                x.id === v.id ? { ...x, isFreePreview: e.target.checked } : x
                              ),
                            }))
                          }
                        />
                        Free preview
                      </label>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <p className="font-bold">PDF Notes ({chapterEdit.draft.pdfs.length})</p>
                {chapterEdit.draft.pdfs.length === 0 && (
                  <p className="text-slate-500">No PDFs in this chapter.</p>
                )}
                {chapterEdit.draft.pdfs.map((pdf) => (
                  <div
                    key={pdf.id}
                    className="flex items-center gap-2 p-2 border rounded-xl bg-slate-50 dark:bg-slate-800"
                  >
                    <input
                      type="text"
                      value={pdf.title}
                      onChange={(e) =>
                        updateDraft((d) => ({
                          ...d,
                          pdfs: d.pdfs.map((x) => (x.id === pdf.id ? { ...x, title: e.target.value } : x)),
                        }))
                      }
                      className="flex-1 min-w-0 p-1.5 border rounded-lg dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => updateDraft((d) => ({ ...d, pdfs: d.pdfs.filter((x) => x.id !== pdf.id) }))}
                      className="px-1.5 py-1 text-red-600 font-bold"
                      aria-label="Remove PDF"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              <p className="text-[10px] text-slate-500">
                Removing a video or PDF here only detaches it from the course. The file stays in Cloudinary.
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={deleteChapter}
                  disabled={savingEdit}
                  className="px-3 py-2 text-red-600 border border-red-200 font-bold rounded-xl disabled:opacity-50"
                >
                  Delete chapter
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setChapterEdit(null)}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="px-5 py-2 bg-blue-600 text-white font-bold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {savingEdit ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};