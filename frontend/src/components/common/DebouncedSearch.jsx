import { useRef, useState } from "react"

function DebouncedSearch({
    defaultValue = "",
    onSearch,
    delay = 400,
    placeholder = "Search...",
    className = "",
}) {
    const [text, setText] = useState(defaultValue)
    const timerRef = useRef(null)

    const handleChange = (event) => {
        const nextValue = event.target.value
        setText(nextValue)

        if (timerRef.current) {
            clearTimeout(timerRef.current)
        }

        timerRef.current = setTimeout(() => {
            onSearch(nextValue)
        }, delay)
    }

    return (
        <input
            type="text"
            className={className}
            placeholder={placeholder}
            value={text}
            onChange={handleChange}
        />
    )
}

export default DebouncedSearch