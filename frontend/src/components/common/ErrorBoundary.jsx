import { Component } from 'react'
import ErrorPage from './ErrorPage'

class ErrorBoundary extends Component {
    constructor(props) {
        super(props)
        this.state = { hasError: false }
    }

    static getDerivedStateFromError() {
        return { hasError: true }
    }

    render() {
        if (this.state.hasError) {
            return <ErrorPage code="500" />
        }
        return this.props.children
    }
}

export default ErrorBoundary
