"use strict";

const overview = document.getElementById("program-overview");
const courseworkList = document.getElementById("coursework-list");
const results = document.getElementById("course-results");

const searchInput = document.getElementById("course-search");
const semesterFilter = document.getElementById("semester-filter");
const categoryFilter = document.getElementById("category-filter");

let programs = [];

function createElement(tag, className = "", text = "") {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== "") {
        element.textContent = text;
    }

    return element;
}

function createStat(value, label) {
    const stat = createElement("div", "program-stat");

    stat.append(
        createElement("span", "program-stat-value", String(value)),
        createElement("span", "program-stat-label", label)
    );

    return stat;
}

function renderProgramOverview() {
    overview.replaceChildren();

    for (const program of programs) {
        const card = createElement("article", "program-card");

        const courseCount = program.semesters.reduce(
            (total, semester) => total + semester.courses.length,
            0
        );

        const documentedSemesters = program.semesters.filter(
            semester => semester.courses.length > 0
        ).length;

        card.append(
            createElement("h2", "", program.institution),
            createElement("p", "program-degree", program.degree)
        );

        const endDate = program.expectedGraduationYear
            ? `${program.expectedGraduationYear} (Expected)`
            : program.graduationYear || "Present";

        card.append(
            createElement(
                "p",
                "program-dates",
                `${program.startYear} – ${endDate}`
            )
        );

        const stats = createElement("div", "program-stats");

        stats.append(
            createStat(program.gpa || "—", "Cumulative GPA"),
            createStat(courseCount, "Courses documented"),
            createStat(documentedSemesters, "Semesters documented")
        );

        card.append(stats);
        overview.append(card);
    }
}

function appendOption(select, value, label) {
    const option = createElement("option", "", label);
    option.value = value;
    select.append(option);
}

function populateFilters() {
    const categories = new Set();

    for (const program of programs) {
        for (const semester of program.semesters) {
            appendOption(
                semesterFilter,
                `${program.id}:${semester.number}`,
                `Semester ${semester.number} – ${semester.term}`
            );

            for (const course of semester.courses) {
                if (course.category) {
                    categories.add(course.category);
                }
            }
        }
    }

    for (const category of [...categories].sort()) {
        appendOption(categoryFilter, category, category);
    }
}

function createDetailSection(title, items) {
    if (!Array.isArray(items) || items.length === 0) {
        return null;
    }

    const section = createElement("div", "course-detail-section");
    const list = createElement("ul");

    section.append(createElement("h4", "", title));

    for (const item of items) {
        list.append(createElement("li", "", item));
    }

    section.append(list);

    return section;
}

function createCourseCard(course) {
    const card = createElement("article", "course-card");
    const meta = createElement("div", "course-meta");

    meta.append(
        createElement("span", "course-code", course.code)
    );

    const gradeLabel = course.grade
        ? `Grade: ${course.grade}`
        : course.status === "in-progress"
            ? "In progress"
            : "Grade pending";

    meta.append(
        createElement("span", "course-grade", gradeLabel)
    );

    card.append(
        meta,
        createElement("h3", "", course.title)
    );

    const metadata = [];

    if (course.category) {
        metadata.push(course.category);
    }

    if (course.credits !== null && course.credits !== undefined) {
        metadata.push(`${course.credits} credits`);
    }

    if (metadata.length) {
        card.append(
            createElement("p", "course-category", metadata.join(" · "))
        );
    }

    card.append(
        createElement("p", "course-description", course.description)
    );

    const tags = createElement("div", "course-tags");

    const uniqueTags = [
        ...new Set([
            ...(course.technologies || []),
            ...(course.skills || [])
        ])
    ].slice(0, 6);

    for (const tag of uniqueTags) {
        tags.append(createElement("span", "", tag));
    }

    if (uniqueTags.length) {
        card.append(tags);
    }

    const details = createElement("details", "course-details");

    details.append(
        createElement("summary", "", "View course details")
    );

    const sections = [
        ["Major topics", course.topics],
        ["Learning outcomes", course.learningOutcomes],
        ["Practical skills", course.skills],
        ["Technologies and tools", course.technologies],
        ["Projects and practical applications", course.projects]
    ];

    let sectionCount = 0;

    for (const [title, items] of sections) {
        const section = createDetailSection(title, items);

        if (section) {
            details.append(section);
            sectionCount++;
        }
    }

    if (sectionCount > 0) {
        card.append(details);
    }

    return card;
}

function courseMatches(course, query, category) {
    const searchableText = [
        course.code,
        course.title,
        course.category,
        course.description,
        ...(course.topics || []),
        ...(course.learningOutcomes || []),
        ...(course.skills || []),
        ...(course.technologies || []),
        ...(course.projects || [])
    ].join(" ").toLowerCase();

    const matchesSearch = query
        .split(/\s+/)
        .every(word => searchableText.includes(word));

    const matchesCategory =
        category === "all" || course.category === category;

    return matchesSearch && matchesCategory;
}

function renderCoursework() {
    courseworkList.replaceChildren();

    const query = searchInput.value.trim().toLowerCase();
    const selectedSemester = semesterFilter.value;
    const selectedCategory = categoryFilter.value;

    let visibleCount = 0;
    let totalCount = 0;

    for (const program of programs) {
        for (const semester of program.semesters) {
            totalCount += semester.courses.length;

            const semesterId = `${program.id}:${semester.number}`;

            if (
                selectedSemester !== "all" &&
                selectedSemester !== semesterId
            ) {
                continue;
            }

            const matchingCourses = semester.courses.filter(
                course => courseMatches(
                    course,
                    query,
                    selectedCategory
                )
            );

            if (matchingCourses.length === 0) {
                continue;
            }

            const section = createElement(
                "section",
                "semester-section"
            );

            const header = createElement("div", "semester-header");

            header.append(
                createElement("h2", "", `Semester ${semester.number}`),
                createElement("span", "semester-term", semester.term)
            );

            const grid = createElement("div", "course-grid");

            for (const course of matchingCourses) {
                grid.append(createCourseCard(course));
                visibleCount++;
            }

            section.append(header, grid);
            courseworkList.append(section);
        }
    }

    results.textContent =
        `Showing ${visibleCount} of ${totalCount} documented courses`;

    if (visibleCount === 0) {
        const message = totalCount === 0
            ? "Coursework documentation is currently being prepared."
            : "No courses match your search. Try changing the filters.";

        courseworkList.append(
            createElement("p", "coursework-message", message)
        );
    }
}

async function initializeCoursework() {
    try {
        const response = await fetch("data/courses.json");

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();

        if (
            data.schemaVersion !== 1 ||
            !Array.isArray(data.programs)
        ) {
            throw new Error("Invalid coursework data format");
        }

        programs = data.programs;

        renderProgramOverview();
        populateFilters();
        renderCoursework();

        searchInput.disabled = false;
        semesterFilter.disabled = false;
        categoryFilter.disabled = false;

        searchInput.addEventListener("input", renderCoursework);
        semesterFilter.addEventListener("change", renderCoursework);
        categoryFilter.addEventListener("change", renderCoursework);

    } catch (error) {
        console.error("Unable to load coursework:", error);

        results.textContent = "Unable to load coursework.";

        courseworkList.replaceChildren(
            createElement(
                "p",
                "coursework-message",
                "Coursework information is temporarily unavailable."
            )
        );
    }
}

initializeCoursework();
