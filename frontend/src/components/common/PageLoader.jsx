import './PageLoader.css'

function PageLoader() {
    return (
        <div className="yumera-loader-screen" role="status" aria-live="polite">
            <div className="yumera-loader-spinner" />
            <span className="yumera-loader-text">YUMERA</span>
        </div>
    )
}

export default PageLoader
