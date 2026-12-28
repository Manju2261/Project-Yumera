import { useRef, useState } from 'react'

function DebouncedSearch({
    defaultValue = '',
    onSearch,
    delay = 400,
    placeholder = 'Search...',
    className = ''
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

    const handleClear = () => {
        if (timerRef.current) {
            clearTimeout(timerRef.current)
        }
        setText('')
        onSearch('')
    }

    return (
        <div
            style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                flex: 1
            }}
        >
            <input
                type="text"
                className={className}
                placeholder={placeholder}
                value={text}
                onChange={handleChange}
                style={{ width: '100%', paddingRight: '32px' }}
            />
            {text && (
                <button
                    type="button"
                    onClick={handleClear}
                    aria-label="Clear search"
                    style={{
                        position: 'absolute',
                        right: '10px',
                        background: 'none',
                        border: 'none',
                        color: '#64748b',
                        fontSize: '14px',
                        cursor: 'pointer',
                        padding: '2px 4px',
                        lineHeight: 1
                    }}
                >
                    ✕
                </button>
            )}
        </div>
    )
}

export default DebouncedSearch
