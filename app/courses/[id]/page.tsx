import Header from "../../../components/shared/Header";
import Footer from "../../../components/shared/Footer";
import CourseBanner from "../../../components/course/CourseBanner";
import CourseOverview, { CourseOverviewProps } from "../../../components/course/CourseOverview";
import CourseSidebar, { CourseSidebarProps } from "../../../components/course/CourseSidebar";
import { db } from "@/db/client";
import { courses } from "@/db/schema/courses";
import { courseModules } from "@/db/schema/courseModules";
import { lessons } from "@/db/schema/lessons";
import { eq } from "drizzle-orm";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function CourseDetailPage({ params }: PageProps) {
  const resolvedParams = await params;
  const courseId = resolvedParams?.id || "1";

  const course = await db.query.courses.findFirst({
    where: eq(courses.id, Number(courseId)),
    with: {
      modules: {
        with: {
          lessons: true,
        },
        orderBy: (modules, { asc }) => [asc(modules.sortOrder)],
      },
    },
  });

  if (!course) {
    // Fallback: render with default data if course not found
    return (
      <div className="min-h-screen bg-[#F2F3F5] flex flex-col font-sans">
        <Header />
        <div className="container py-20 text-center">
          <h1 className="text-4xl font-bold text-[#19232B]">Course Not Found</h1>
          <p className="mt-4 text-slate-600">The course you are looking for does not exist.</p>
        </div>
        <Footer />
      </div>
    );
  }

  // Count total lessons and hours
  const totalLessons = course.modules.reduce(
    (acc, m) => acc + m.lessons.length,
    0
  );
  const totalHours = course.modules.reduce(
    (acc, m) => acc + parseInt(m.duration.replace(/\D/g, "") || "0"),
    0
  );

  // Build curriculum from modules and lessons
  const curriculum: CourseOverviewProps["curriculum"] = course.modules.map(
    (module, idx) => ({
      id: idx + 1,
      title: module.title,
      lessonsCount: `${module.lessons.length} Lessons`,
      duration: module.duration,
      lessons: module.lessons.map((lesson) => ({
        name: lesson.name,
        duration: lesson.duration,
        preview: lesson.isPreview,
      })),
    })
  );

  const price = Number(course.price || 0);
  const originalPrice = Math.round(price * 1.5);
  const discount = price > 0 ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

  const courseData = {
    title: course.title,
    category: course.category,
    rating: 5.0,
    reviewsCount: 0,
    instructorName: course.instructor,
    instructorTitle: "Expert Instructor",
    instructorImage: "/images/instructor.jpg",
    instructorRating: 5.0,
    instructorStudents: "0+ Students",
    instructorExperience: "5+ Years Experience",
    instructorBio: `Learn ${course.title} from industry experts at Skill Aura Academy.`,
    lastUpdated: "2026",
    language: "Hindi & English",
    priceInr: `₹${price.toLocaleString()}`,
    originalPriceInr: `₹${originalPrice.toLocaleString()}`,
    discountPercentage: discount > 0 ? `${discount}% OFF` : "",
    previewImage: course.imageUrl || "/images/course-default.jpg",
    duration: course.duration,
    lessons: `${totalLessons} Lessons`,
    seats: "0 Enrolled",
    description: course.description || "No description available.",
    whatYouWillLearn: [
      "Master practical, industry-relevant skills through hands-on projects.",
      "Learn from experienced instructors with real-world expertise.",
      "Get freelancing and client project assistance upon completion.",
      "Earn a verified certificate to showcase to global clients.",
    ],
    totalModules: `${course.modules.length} Modules`,
    totalLessons: `${totalLessons} Lessons`,
    totalHours: `${totalHours} Hours Total`,
    curriculum,
  };

  return (
    <div className="min-h-screen bg-[#F2F3F5] flex flex-col font-sans">
      {/* Navigation Header */}
      <Header />

      {/* Course Banner */}
      <CourseBanner
        title={courseData.title}
        category={courseData.category}
        rating={courseData.rating}
        reviewsCount={courseData.reviewsCount}
        instructorName={courseData.instructorName}
        lastUpdated={courseData.lastUpdated}
        language={courseData.language}
      />

      {/* Main Content & Sticky Sidebar Grid */}
      <main className="flex-1 container py-16 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Overview & Curriculum (lg:col-span-8) */}
          <div className="lg:col-span-8">
            <CourseOverview
              description={courseData.description}
              whatYouWillLearn={courseData.whatYouWillLearn}
              totalModules={courseData.totalModules}
              totalLessons={courseData.totalLessons}
              totalHours={courseData.totalHours}
              curriculum={courseData.curriculum}
              instructorName={courseData.instructorName}
              instructorTitle={courseData.instructorTitle}
              instructorImage={courseData.instructorImage}
              instructorRating={courseData.instructorRating}
              instructorStudents={courseData.instructorStudents}
              instructorExperience={courseData.instructorExperience}
              instructorBio={courseData.instructorBio}
            />
          </div>

          {/* Right Column: Sticky Sidebar with INR Pricing (lg:col-span-4) */}
          <div className="lg:col-span-4 relative lg:sticky lg:top-24 h-fit">
            <CourseSidebar
              priceInr={courseData.priceInr}
              originalPriceInr={courseData.originalPriceInr}
              discountPercentage={courseData.discountPercentage}
              previewImage={courseData.previewImage}
              duration={courseData.duration}
              lessons={courseData.lessons}
              seats={courseData.seats}
              language={courseData.language}
              courseTitle={courseData.title}
            />
          </div>
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
