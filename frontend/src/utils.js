export function getStatusBadgeClass(status) {
  switch (status) {
    case "Completed":
      return "badge badge-completed";
    case "Review":
      return "badge badge-review";
    case "In Progress":
      return "badge badge-in-progress";
    default:
      return "badge badge-not-started";
  }
}

export function getRiskBadgeClass(riskLevel) {
  switch (riskLevel) {
    case "High Risk":
      return "badge badge-high-risk";
    case "Medium Risk":
      return "badge badge-medium-risk";
    default:
      return "badge badge-low-risk";
  }
}

export function getLikelihoodBadgeClass(likelihood) {
  switch (likelihood) {
    case "High":
      return "badge badge-high-likelihood";
    case "Medium":
      return "badge badge-medium-likelihood";
    case "Low":
      return "badge badge-low-likelihood";
    default:
      return "badge badge-very-low-likelihood";
  }
}
