import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { addPropertyControls, ControlType } from "framer"

type Country = "IN" | "US"
type SortOption = "default" | "low" | "high"

interface Course {
    courseName: string
    courseCode: string
    description: string
    mainCategory: string
    shortCourse?: string
    courseType?: string
    pricePaise: number
    priceUsdCents: number
    mangoId?: string
    refundable: boolean
}

interface Props {
    heading: string
    cardBackground: string
}

const BASE_URL = "https://syncsphere-hiv6.onrender.com"

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight auto
 */
export default function SkillpathCourses({
    heading = "Explore Courses",
    cardBackground = "#FFFFFF",
}: Props) {
    const sectionRef = useRef<HTMLElement | null>(null)

    const [courses, setCourses] = useState<Course[]>([])
    const [country, setCountry] = useState<Country>("US")

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)

    const [countryFallback, setCountryFallback] = useState(false)

    const [search, setSearch] = useState("")
    const [sort, setSort] = useState<SortOption>("default")

    const [componentWidth, setComponentWidth] = useState(1200)

    /**
     * Detect the width of THIS Framer component.
     *
     * This is better than window.innerWidth because the
     * component can be narrower than the browser window.
     */
    useEffect(() => {
        const element = sectionRef.current

        if (!element) return

        const updateWidth = () => {
            setComponentWidth(element.getBoundingClientRect().width)
        }

        updateWidth()

        const observer = new ResizeObserver(() => {
            updateWidth()
        })

        observer.observe(element)

        return () => {
            observer.disconnect()
        }
    }, [])

    /**
     * Country detection is optional.
     *
     * If it fails, courses are still useful, so we fall
     * back to USD instead of failing the entire section.
     */
    const fetchCountry = async (): Promise<Country> => {
        try {
            const response = await fetch(
                `${BASE_URL}/assignment/country-code`,
                {
                    method: "GET",
                }
            )

            if (!response.ok) {
                throw new Error("Country request failed")
            }

            const data = await response.json()

            const detectedCountry = String(
                data?.country_code || ""
            ).toUpperCase()

            if (detectedCountry === "IN") {
                setCountryFallback(false)
                return "IN"
            }

            setCountryFallback(false)
            return "US"
        } catch {
            setCountryFallback(true)

            return "US"
        }
    }

    /**
     * Course data is required.
     *
     * If this request fails, the user gets a friendly
     * error message and a retry button.
     */
    const fetchCourses = async (): Promise<Course[]> => {
        const response = await fetch(`${BASE_URL}/assignment/course-data`, {
            method: "GET",
        })

        if (!response.ok) {
            throw new Error("Course request failed")
        }

        const data = await response.json()

        if (!Array.isArray(data)) {
            return []
        }

        return data
    }

    /**
     * Load both endpoints.
     *
     * fetchCountry handles its own failure and returns
     * US as fallback.
     *
     * fetchCourses failure goes to the error state.
     */
    const loadData = useCallback(async () => {
        setLoading(true)
        setError(false)

        try {
            const [courseData, detectedCountry] = await Promise.all([
                fetchCourses(),
                fetchCountry(),
            ])

            setCourses(courseData)
            setCountry(detectedCountry)
        } catch {
            setError(true)
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        loadData()
    }, [loadData])

    /**
     * Get numeric price.
     *
     * API values are stored in paise/cents,
     * so we MUST divide by 100.
     */
    const getPrice = (course: Course) => {
        if (country === "IN") {
            return course.pricePaise / 100
        }

        return course.priceUsdCents / 100
    }

    /**
     * Format the price correctly for each country.
     *
     * 199900 paise -> ₹1,999
     * 3999 cents   -> $39.99
     */
    const formatPrice = (course: Course) => {
        if (country === "IN") {
            return new Intl.NumberFormat("en-IN", {
                style: "currency",
                currency: "INR",
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
            }).format(course.pricePaise / 100)
        }

        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD",
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(course.priceUsdCents / 100)
    }

    /**
     * Search + sort courses without modifying
     * the original API array.
     */
    const visibleCourses = useMemo(() => {
        const query = search.trim().toLowerCase()

        let result = courses.filter((course) =>
            course.courseName.toLowerCase().includes(query)
        )

        if (sort === "low") {
            result = [...result].sort((a, b) => getPrice(a) - getPrice(b))
        }

        if (sort === "high") {
            result = [...result].sort((a, b) => getPrice(b) - getPrice(a))
        }

        return result
    }, [courses, country, search, sort])

    /**
     * Responsive layout based on actual component width.
     */
    const columns = componentWidth < 620 ? 1 : componentWidth < 950 ? 2 : 3

    const isMobile = componentWidth < 620
    const isTablet = componentWidth < 950

    const gridStyle: React.CSSProperties = {
        display: "grid",
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        gap: isMobile ? 14 : 20,
        width: "100%",
    }

    return (
        <section
            ref={sectionRef}
            style={{
                width: "100%",
                boxSizing: "border-box",
                padding: isMobile
                    ? "44px 16px"
                    : isTablet
                      ? "56px 24px"
                      : "64px 32px",
                background:
                    "linear-gradient(135deg, #F8FAFF 0%, #F8FAFC 45%, #F3F6FA 100%)",
                color: "#0F172A",
                fontFamily:
                    "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
            }}
        >
            <div
                style={{
                    width: "100%",
                    maxWidth: 1160,
                    margin: "0 auto",
                }}
            >
                {/* Header */}
                <div
                    style={{
                        display: "flex",
                        flexDirection: isTablet ? "column" : "row",
                        alignItems: isTablet ? "stretch" : "flex-end",
                        justifyContent: "space-between",
                        gap: 24,
                        marginBottom: 32,
                    }}
                >
                    <div>
                        <p
                            style={{
                                margin: "0 0 10px",
                                color: "#6366F1",
                                fontSize: 12,
                                lineHeight: 1,
                                fontWeight: 700,
                                letterSpacing: "0.12em",
                                textTransform: "uppercase",
                            }}
                        >
                            Explore Skillpath
                        </p>

                        <h2
                            style={{
                                margin: 0,
                                fontSize: isMobile ? 28 : isTablet ? 32 : 38,
                                lineHeight: 1.08,
                                letterSpacing: "-0.035em",
                                fontWeight: 750,
                                color: "#0F172A",
                            }}
                        >
                            {heading}
                        </h2>

                        {countryFallback && !loading && !error && (
                            <p
                                style={{
                                    margin: "10px 0 0",
                                    fontSize: 12,
                                    color: "#64748B",
                                }}
                            >
                                Location unavailable — prices shown in USD.
                            </p>
                        )}
                    </div>

                    {!loading && !error && courses.length > 0 && (
                        <div
                            style={{
                                display: "flex",
                                flexDirection: isMobile ? "column" : "row",
                                gap: 10,
                                width: isTablet ? "100%" : "auto",
                            }}
                        >
                            <input
                                type="search"
                                value={search}
                                placeholder="Search courses..."
                                aria-label="Search courses"
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                style={{
                                    width:
                                        isTablet && !isMobile
                                            ? "100%"
                                            : isMobile
                                              ? "100%"
                                              : 230,
                                    minWidth: 0,
                                    height: 44,
                                    padding: "0 14px",
                                    boxSizing: "border-box",
                                    border: "1px solid #DCE3EC",
                                    borderRadius: 12,
                                    background: "#FFFFFF",
                                    color: "#0F172A",
                                    fontSize: 14,
                                    outline: "none",
                                }}
                            />

                            <select
                                value={sort}
                                aria-label="Sort courses by price"
                                onChange={(event) =>
                                    setSort(event.target.value as SortOption)
                                }
                                style={{
                                    width: isMobile ? "100%" : 170,
                                    height: 44,
                                    padding: "0 12px",
                                    boxSizing: "border-box",
                                    border: "1px solid #DCE3EC",
                                    borderRadius: 12,
                                    background: "#FFFFFF",
                                    color: "#0F172A",
                                    fontSize: 14,
                                    cursor: "pointer",
                                }}
                            >
                                <option value="default">Sort by price</option>

                                <option value="low">Low to high</option>

                                <option value="high">High to low</option>
                            </select>
                        </div>
                    )}
                </div>

                {/* Loading */}
                {loading && (
                    <div style={gridStyle}>
                        {Array.from({
                            length: 6,
                        }).map((_, index) => (
                            <SkeletonCard
                                key={index}
                                background={cardBackground}
                            />
                        ))}
                    </div>
                )}

                {/* Error */}
                {!loading && error && (
                    <div
                        style={{
                            minHeight: 220,
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: 32,
                            boxSizing: "border-box",
                            textAlign: "center",
                            background: "#FFFFFF",
                            border: "1px solid #E2E8F0",
                            borderRadius: 20,
                        }}
                    >
                        <div
                            style={{
                                width: 46,
                                height: 46,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                marginBottom: 16,
                                borderRadius: 14,
                                background: "#F1F5F9",
                                fontSize: 20,
                            }}
                        >
                            ↻
                        </div>

                        <h3
                            style={{
                                margin: 0,
                                fontSize: 20,
                                lineHeight: 1.25,
                            }}
                        >
                            Courses took a little detour.
                        </h3>

                        <p
                            style={{
                                margin: "8px 0 0",
                                color: "#64748B",
                                fontSize: 14,
                                lineHeight: 1.5,
                            }}
                        >
                            We couldn't load the courses right now.
                        </p>

                        <button
                            type="button"
                            onClick={loadData}
                            style={{
                                height: 42,
                                marginTop: 18,
                                padding: "0 18px",
                                border: "none",
                                borderRadius: 11,
                                background: "#0F172A",
                                color: "#FFFFFF",
                                fontSize: 14,
                                fontWeight: 650,
                                cursor: "pointer",
                            }}
                        >
                            Try Again
                        </button>
                    </div>
                )}

                {/* API returned [] */}
                {!loading && !error && courses.length === 0 && (
                    <EmptyState
                        title="No courses yet"
                        message="New learning paths will appear here when they're available."
                    />
                )}

                {/* Search produced no matches */}
                {!loading &&
                    !error &&
                    courses.length > 0 &&
                    visibleCourses.length === 0 && (
                        <EmptyState
                            title="No matches found"
                            message="Try searching for a different course name."
                        />
                    )}

                {/* Courses */}
                {!loading && !error && visibleCourses.length > 0 && (
                    <div style={gridStyle}>
                        {visibleCourses.map((course) => (
                            <article
                                key={course.courseCode}
                                style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    minWidth: 0,
                                    minHeight: 235,
                                    padding: 22,
                                    boxSizing: "border-box",
                                    background: cardBackground,
                                    border: "1px solid #E2E8F0",
                                    borderRadius: 20,
                                    boxShadow:
                                        "0 8px 24px rgba(15, 23, 42, 0.05)",
                                }}
                            >
                                {/* Badges */}
                                <div
                                    style={{
                                        display: "flex",
                                        alignItems: "flex-start",
                                        justifyContent: "space-between",
                                        gap: 10,
                                        marginBottom: 18,
                                    }}
                                >
                                    <span
                                        style={{
                                            display: "inline-flex",
                                            width: "fit-content",
                                            padding: "6px 9px",
                                            borderRadius: 999,
                                            background: "#EEF2FF",
                                            color: "#4F46E5",
                                            fontSize: 11,
                                            lineHeight: 1,
                                            fontWeight: 700,
                                        }}
                                    >
                                        {course.mainCategory}
                                    </span>

                                    {course.refundable && (
                                        <span
                                            style={{
                                                flexShrink: 0,
                                                padding: "6px 9px",
                                                borderRadius: 999,
                                                background: "#ECFDF5",
                                                color: "#047857",
                                                fontSize: 11,
                                                lineHeight: 1,
                                                fontWeight: 700,
                                            }}
                                        >
                                            Refundable
                                        </span>
                                    )}
                                </div>

                                {/* Name */}
                                <h3
                                    style={{
                                        margin: 0,
                                        color: "#0F172A",
                                        fontSize: 19,
                                        lineHeight: 1.25,
                                        letterSpacing: "-0.02em",
                                        fontWeight: 700,
                                    }}
                                >
                                    {course.courseName}
                                </h3>

                                {/* Two line description */}
                                <p
                                    style={{
                                        margin: "12px 0 0",
                                        color: "#64748B",
                                        fontSize: 14,
                                        lineHeight: 1.5,
                                        display: "-webkit-box",
                                        WebkitLineClamp: 2,
                                        WebkitBoxOrient: "vertical",
                                        overflow: "hidden",
                                    }}
                                >
                                    {course.description}
                                </p>

                                {/* Price */}
                                <div
                                    style={{
                                        marginTop: "auto",
                                        paddingTop: 26,
                                    }}
                                >
                                    <span
                                        style={{
                                            display: "block",
                                            marginBottom: 5,
                                            color: "#94A3B8",
                                            fontSize: 10,
                                            fontWeight: 700,
                                            letterSpacing: "0.08em",
                                            textTransform: "uppercase",
                                        }}
                                    >
                                        Course price
                                    </span>

                                    <strong
                                        style={{
                                            color: "#0F172A",
                                            fontSize: 22,
                                            lineHeight: 1,
                                            fontWeight: 750,
                                        }}
                                    >
                                        {formatPrice(course)}
                                    </strong>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </section>
    )
}

/**
 * Loading skeleton.
 */
function SkeletonCard({ background }: { background: string }) {
    const lineStyle: React.CSSProperties = {
        height: 11,
        borderRadius: 8,
        background: "#E8EDF3",
    }

    return (
        <div
            style={{
                height: 235,
                padding: 22,
                boxSizing: "border-box",
                background,
                border: "1px solid #E2E8F0",
                borderRadius: 20,
            }}
        >
            <div
                style={{
                    ...lineStyle,
                    width: "32%",
                    height: 22,
                }}
            />

            <div
                style={{
                    ...lineStyle,
                    width: "68%",
                    height: 20,
                    marginTop: 24,
                }}
            />

            <div
                style={{
                    ...lineStyle,
                    width: "95%",
                    marginTop: 18,
                }}
            />

            <div
                style={{
                    ...lineStyle,
                    width: "75%",
                    marginTop: 8,
                }}
            />

            <div
                style={{
                    ...lineStyle,
                    width: "30%",
                    height: 22,
                    marginTop: 42,
                }}
            />
        </div>
    )
}

/**
 * Reusable empty state.
 */
function EmptyState({ title, message }: { title: string; message: string }) {
    return (
        <div
            style={{
                minHeight: 200,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: 32,
                boxSizing: "border-box",
                textAlign: "center",
                background: "#FFFFFF",
                border: "1px solid #E2E8F0",
                borderRadius: 20,
            }}
        >
            <h3
                style={{
                    margin: 0,
                    color: "#0F172A",
                    fontSize: 20,
                }}
            >
                {title}
            </h3>

            <p
                style={{
                    margin: "8px 0 0",
                    maxWidth: 400,
                    color: "#64748B",
                    fontSize: 14,
                    lineHeight: 1.5,
                }}
            >
                {message}
            </p>
        </div>
    )
}

addPropertyControls(SkillpathCourses, {
    heading: {
        type: ControlType.String,
        title: "Heading",
        defaultValue: "Explore Courses",
    },

    cardBackground: {
        type: ControlType.Color,
        title: "Card Color",
        defaultValue: "#FFFFFF",
    },
})
