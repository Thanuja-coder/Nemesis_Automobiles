# How a review works

## From car to supplier

The public showroom uses a separate scene for the rotating GT. Signing in opens the parts catalogue. The model has 14 exterior, 21 engine and 14 interior groups. The same component IDs identify the geometry, catalogue entries and products assigned to each supplier.

Selecting a part lists its suppliers in descending order of risk. Isolate hides the rest of the assembly. Drag or use the arrow keys to rotate. Use the mouse wheel or zoom controls to change the view. The renderer uses WebGL when available and falls back to a software renderer.

## Risk and approval

The browser previews a score with the same rules the server uses when saving a review. The server validates the inputs and calculates the decision independently. Each score starts at zero. Penalties add up to a maximum displayed score of 100.

| Input | Points added |
| --- | --- |
| Missing or expired mandatory certificate | 60 |
| Missing GST registration or business licence | 30 each |
| Document awaiting verification | 10 each |
| On-time delivery below 75%, 85% or 95% | 35, 22 or 10, using the first matching threshold |
| Quality rating of 1, 2, 3, 4 or 5 | 30, 22, 15, 8 or 0 |
| Complaints in 90 days | 8 each, up to 32 |
| Financial watch or distress | 12 or 30 |
| Partial or failed compliance | 20 or 60 |

Low risk covers 0–24, medium covers 25–59 and high covers 60–100. Approval requires a score below 60, verified documents, a current certificate and full compliance. The expiry date counts as a valid day in India.

## Records and access

Each save writes the supplier and a dated snapshot in one transaction. A version check rejects stale edits. A saved edit reopens review. When a certificate expires, the next authenticated supplier request reopens the approval and records a system event.

Passwords use salted scrypt hashes. Sessions use an HttpOnly, SameSite=Strict cookie and expire after eight hours. Administrator invitations expire after 15 minutes or first use. Restarting clears sessions and unused invitations.

The app listens on the local computer. Anyone with direct database access can change its contents, including the audit log. Use fictional data for demonstrations.
