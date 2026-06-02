import React from "react";

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Error Boundary caught:", error);
    console.error("Error Info:", errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-panel" style={{ padding: "1rem", backgroundColor: "#fee2e2", border: "1px solid #fca5a5", borderRadius: "0.5rem" }}>
          <h3 style={{ color: "#991b1b", marginTop: 0 }}>Something went wrong</h3>
          <details style={{ whiteSpace: "pre-wrap", color: "#7f1d1d", fontSize: "0.875rem" }}>
            <summary>Error details</summary>
            {this.state.error?.toString()}
          </details>
        </div>
      );
    }

    return this.props.children;
  }
}
