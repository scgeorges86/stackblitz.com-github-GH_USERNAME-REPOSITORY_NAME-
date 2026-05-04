
import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  Home,
  Plus,
  RefreshCcw,
  ShoppingCart,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";

const uid = () => Math.random().toString(36).slice(2, 10);

const currency = (value) =>
  Number(value || 0).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });

const createDemoState = () => {
  const steve = { id: "u_steve", name: "Steve", email: "steve@example.com" };
  const tyler = { id: "u_tyler", name: "Tyler", email: "tyler@example.com" };
  const alex = { id: "u_alex", name: "Alex", email: "alex@example.com" };

  const group = {
    id: "g_apartment_204",
    name: "Apartment 204",
    members: [steve, tyler, alex],
    createdBy: steve.id,
  };

  const cart = {
    id: "c_weekend_groceries",
    groupId: group.id,
    name: "Weekend Groceries",
    merchant: "Grocery / Household Run",
    status: "Draft",
    createdBy: steve.id,
    paid: false,
    notes: "Demo cart using the original prototype logic.",
  };

  const items = [
    {
      id: "i_paper_towels",
      cartId: cart.id,
      name: "Paper Towels",
      price: 12,
      qty: 1,
      splitType: "Equal",
      participants: [steve.id, tyler.id, alex.id],
      assignedUserId: "",
      note: "Shared household item",
    },
    {
      id: "i_pizza",
      cartId: cart.id,
      name: "Pizza",
      price: 18,
      qty: 1,
      splitType: "Subgroup",
      participants: [steve.id, tyler.id],
      assignedUserId: "",
      note: "Steve + Tyler only",
    },
    {
      id: "i_protein_powder",
      cartId: cart.id,
      name: "Protein Powder",
      price: 30,
      qty: 1,
      splitType: "Personal",
      participants: [tyler.id],
      assignedUserId: tyler.id,
      note: "Tyler only",
    },
    {
      id: "i_delivery_fee",
      cartId: cart.id,
      name: "Delivery Fee",
      price: 5,
      qty: 1,
      splitType: "Equal",
      participants: [steve.id, tyler.id, alex.id],
      assignedUserId: "",
      note: "Fee line item",
    },
  ];

  return {
    groups: [group],
    carts: [cart],
    items,
    approvals: [],
    activeGroupId: group.id,
    activeCartId: cart.id,
    currentUserId: steve.id,
  };
};

function calculateShares(cart, group, items) {
  const shares = {};
  group?.members?.forEach((member) => {
    shares[member.id] = {
      userId: member.id,
      total: 0,
      lines: [],
    };
  });

  items
    .filter((item) => item.cartId === cart?.id)
    .forEach((item) => {
      const lineTotal = Number(item.price || 0) * Number(item.qty || 1);
      let participantIds = [];

      if (item.splitType === "Equal") {
        participantIds = group.members.map((member) => member.id);
      }

      if (item.splitType === "Subgroup") {
        participantIds = item.participants || [];
      }

      if (item.splitType === "Personal") {
        participantIds = [item.assignedUserId].filter(Boolean);
      }

      if (item.splitType === "Custom") {
        participantIds = item.participants || [];
      }

      if (!participantIds.length) return;

      const amount = lineTotal / participantIds.length;
      participantIds.forEach((userId) => {
        if (!shares[userId]) return;
        shares[userId].total += amount;
        shares[userId].lines.push({ item, amount });
      });
    });

  return shares;
}

function StatusPill({ status }) {
  const className =
    status === "Approved"
      ? "pill approved"
      : status === "Pending Approval" || status === "Pending"
      ? "pill pending"
      : status === "Denied" || status === "Suggest Edit"
      ? "pill denied"
      : status === "Paid"
      ? "pill paid"
      : "pill draft";

  return <span className={className}>{status}</span>;
}

function EmptyState({ icon: Icon, title, body }) {
  return (
    <div className="empty-state">
      <div className="empty-icon"><Icon size={24} /></div>
      <h3>{title}</h3>
      <p>{body}</p>
    </div>
  );
}

function Panel({ title, subtitle, children, right }) {
  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}

function ApprovalList({ approvals, members }) {
  return (
    <div className="mini-panel">
      <h3>Approval status</h3>
      <div className="stack">
        {members.map((member) => {
          const approval = approvals.find((a) => a.userId === member.id);
          return (
            <div key={member.id} className="approval-row">
              <div>
                <strong>{member.name}</strong>
                <small>{approval?.note || "No note"}</small>
              </div>
              <StatusPill status={approval?.status || "Pending"} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function EvenlyApp() {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem("evenly_v1_state");
      return saved ? JSON.parse(saved) : createDemoState();
    } catch {
      return createDemoState();
    }
  });

  const [view, setView] = useState("cart");
  const [newMember, setNewMember] = useState("");
  const [newGroup, setNewGroup] = useState("");
  const [newCart, setNewCart] = useState("");
  const [newMerchant, setNewMerchant] = useState("");
  const [approvalNote, setApprovalNote] = useState("");
  const [itemDraft, setItemDraft] = useState({
    name: "",
    price: "",
    qty: 1,
    splitType: "Equal",
    assignedUserId: "",
    participants: [],
    note: "",
  });

  useEffect(() => {
    localStorage.setItem("evenly_v1_state", JSON.stringify(state));
  }, [state]);

  const activeGroup = useMemo(
    () => state.groups.find((group) => group.id === state.activeGroupId) || state.groups[0],
    [state.groups, state.activeGroupId]
  );

  const activeCart = useMemo(
    () => state.carts.find((cart) => cart.id === state.activeCartId) || state.carts[0],
    [state.carts, state.activeCartId]
  );

  const cartItems = useMemo(
    () => state.items.filter((item) => item.cartId === activeCart?.id),
    [state.items, activeCart?.id]
  );

  const shares = useMemo(
    () => calculateShares(activeCart, activeGroup, state.items),
    [activeCart, activeGroup, state.items]
  );

  const cartApprovals = useMemo(
    () => state.approvals.filter((approval) => approval.cartId === activeCart?.id),
    [state.approvals, activeCart?.id]
  );

  const currentUser = activeGroup?.members?.find((member) => member.id === state.currentUserId) || activeGroup?.members?.[0];
  const cartSubtotal = cartItems.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 1), 0);
  const approvedCount = cartApprovals.filter((approval) => approval.status === "Approved").length;
  const deniedCount = cartApprovals.filter((approval) => approval.status === "Denied" || approval.status === "Suggest Edit").length;
  const allApproved = cartApprovals.length > 0 && approvedCount === cartApprovals.length;

  const createGroup = () => {
    const name = newGroup.trim();
    if (!name) return;
    const you = { id: uid(), name: "You", email: "you@example.com" };
    const group = { id: uid(), name, members: [you], createdBy: you.id };
    setState((prev) => ({
      ...prev,
      groups: [...prev.groups, group],
      activeGroupId: group.id,
      currentUserId: you.id,
      activeCartId: "",
    }));
    setNewGroup("");
    setView("group");
  };

  const addMember = () => {
    const name = newMember.trim();
    if (!name || !activeGroup) return;
    const member = { id: uid(), name, email: `${name.toLowerCase().replace(/\s+/g, ".")}@example.com` };
    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((group) =>
        group.id === activeGroup.id ? { ...group, members: [...group.members, member] } : group
      ),
    }));
    setNewMember("");
  };

  const createCart = () => {
    const name = newCart.trim();
    if (!name || !activeGroup) return;
    const cart = {
      id: uid(),
      groupId: activeGroup.id,
      name,
      merchant: newMerchant.trim() || "Manual cart",
      status: "Draft",
      createdBy: state.currentUserId,
      paid: false,
      notes: "",
    };
    setState((prev) => ({
      ...prev,
      carts: [...prev.carts, cart],
      activeCartId: cart.id,
    }));
    setNewCart("");
    setNewMerchant("");
    setView("cart");
  };

  const addItem = () => {
    if (!activeCart || !itemDraft.name.trim()) return;
    const price = Number(itemDraft.price);
    const qty = Number(itemDraft.qty || 1);
    if (!Number.isFinite(price) || price < 0 || !Number.isFinite(qty) || qty <= 0) return;

    let participants = itemDraft.participants;
    let assignedUserId = itemDraft.assignedUserId;

    if (itemDraft.splitType === "Equal") {
      participants = activeGroup.members.map((member) => member.id);
      assignedUserId = "";
    }

    if (itemDraft.splitType === "Personal") {
      assignedUserId = assignedUserId || activeGroup.members[0]?.id;
      participants = [assignedUserId];
    }

    if ((itemDraft.splitType === "Subgroup" || itemDraft.splitType === "Custom") && participants.length === 0) {
      participants = activeGroup.members.map((member) => member.id);
    }

    const item = {
      id: uid(),
      cartId: activeCart.id,
      name: itemDraft.name.trim(),
      price,
      qty,
      splitType: itemDraft.splitType,
      assignedUserId,
      participants,
      note: itemDraft.note.trim(),
    };

    setState((prev) => ({ ...prev, items: [...prev.items, item] }));
    setItemDraft({
      name: "",
      price: "",
      qty: 1,
      splitType: "Equal",
      assignedUserId: "",
      participants: [],
      note: "",
    });
  };

  const removeItem = (id) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== id),
    }));
  };

  const sendForApproval = () => {
    if (!activeCart || !activeGroup) return;
    const approvals = activeGroup.members.map((member) => ({
      id: uid(),
      cartId: activeCart.id,
      userId: member.id,
      status: "Pending",
      note: "",
    }));

    setState((prev) => ({
      ...prev,
      carts: prev.carts.map((cart) =>
        cart.id === activeCart.id ? { ...cart, status: "Pending Approval", paid: false } : cart
      ),
      approvals: [...prev.approvals.filter((approval) => approval.cartId !== activeCart.id), ...approvals],
    }));
    setView("approve");
  };

  const submitApproval = (status) => {
    if (!activeCart || !currentUser) return;
    let updatedApprovals = state.approvals.map((approval) =>
      approval.cartId === activeCart.id && approval.userId === currentUser.id
        ? { ...approval, status, note: approvalNote.trim() }
        : approval
    );

    if (!updatedApprovals.some((approval) => approval.cartId === activeCart.id && approval.userId === currentUser.id)) {
      updatedApprovals = [
        ...updatedApprovals,
        { id: uid(), cartId: activeCart.id, userId: currentUser.id, status, note: approvalNote.trim() },
      ];
    }

    const related = updatedApprovals.filter((approval) => approval.cartId === activeCart.id);
    const everyApproved = related.length === activeGroup.members.length && related.every((approval) => approval.status === "Approved");
    const anyDenied = related.some((approval) => approval.status === "Denied" || approval.status === "Suggest Edit");

    setState((prev) => ({
      ...prev,
      approvals: updatedApprovals,
      carts: prev.carts.map((cart) =>
        cart.id === activeCart.id
          ? { ...cart, status: everyApproved ? "Approved" : anyDenied ? "Denied" : "Pending Approval" }
          : cart
      ),
    }));
    setApprovalNote("");
  };

  const markPaid = () => {
    if (!activeCart) return;
    setState((prev) => ({
      ...prev,
      carts: prev.carts.map((cart) =>
        cart.id === activeCart.id ? { ...cart, status: "Paid", paid: true } : cart
      ),
    }));
  };

  const resetDemo = () => {
    setState(createDemoState());
    setView("cart");
  };

  const exportSummary = () => {
    const rows = activeGroup.members.map((member) => `${member.name}: ${currency(shares[member.id]?.total || 0)}`);
    const itemRows = cartItems.map(
      (item) => `- ${item.name}: ${currency(Number(item.price) * Number(item.qty))} (${item.splitType})`
    );
    const text = `Evenly Summary\n${activeCart.name}\n\nItems:\n${itemRows.join("\n")}\n\nTotals:\n${rows.join("\n")}`;
    navigator.clipboard?.writeText(text);
    alert("Summary copied to clipboard.");
  };

  const memberName = (id) => activeGroup?.members?.find((member) => member.id === id)?.name || "Unknown";

  const navItems = [
    { id: "home", label: "Home", icon: Home },
    { id: "group", label: "Group", icon: Users },
    { id: "cart", label: "Cart", icon: ShoppingCart },
    { id: "approve", label: "Approve", icon: Check },
    { id: "summary", label: "Summary", icon: CircleDollarSign },
  ];

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon"><Sparkles size={22} /></div>
          <div>
            <h1>Evenly</h1>
            <p>Shared carts. Clear totals. Less tension.</p>
          </div>
        </div>

        <div className="top-actions">
          <select
            value={state.currentUserId}
            onChange={(e) => setState((prev) => ({ ...prev, currentUserId: e.target.value }))}
          >
            {activeGroup?.members?.map((member) => (
              <option key={member.id} value={member.id}>Acting as {member.name}</option>
            ))}
          </select>
          <button className="secondary-button" onClick={resetDemo}><RefreshCcw size={16} /> Reset Demo</button>
        </div>
      </header>

      <main className="layout">
        <aside className="sidebar">
          <nav>
            {navItems.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setView(id)} className={view === id ? "nav active" : "nav"}>
                <span><Icon size={18} /> {label}</span>
                <ChevronRight size={16} />
              </button>
            ))}
          </nav>

          <div className="side-card">
            <small>Active group</small>
            <strong>{activeGroup?.name || "No group"}</strong>
            <p>{activeGroup?.members?.length || 0} members</p>
          </div>

          <div className="side-card green">
            <small>V1 rule</small>
            <p>No real payments yet. Just agreement, totals, and manual paid status.</p>
          </div>
        </aside>

        <section className="content">
          {view === "home" && (
            <div className="stack">
              <div className="hero">
                <div>
                  <span className="eyebrow">V1 Prototype · Local browser app</span>
                  <h2>Group shopping without awkward money math.</h2>
                  <p>Create shared carts, assign items, approve your share, and see exactly what each person owes before anyone pays.</p>
                  <div className="button-row">
                    <button className="primary-button" onClick={() => setView("cart")}>Open demo cart</button>
                    <button className="secondary-button" onClick={() => setView("group")}>Edit group</button>
                  </div>
                </div>
                <div className="phone-card">
                  <div className="phone-inner">
                    <div className="phone-head">
                      <div>
                        <small>{activeCart?.name}</small>
                        <strong>{currency(cartSubtotal)}</strong>
                      </div>
                      <StatusPill status={activeCart?.status || "Draft"} />
                    </div>
                    <div className="stack">
                      {activeGroup?.members?.map((member) => (
                        <div key={member.id} className="total-row">
                          <span className="avatar">{member.name.slice(0, 1)}</span>
                          <strong>{member.name}</strong>
                          <b>{currency(shares[member.id]?.total || 0)}</b>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="feature-grid">
                {[
                  [ShoppingCart, "Build a shared cart", "Add groceries, takeout, household supplies, fees, tax, and tip."],
                  [Users, "Assign who pays", "Split equally, assign personal items, or split between a subgroup."],
                  [Check, "Approve before paying", "Each member reviews their share so the money conversation is clear upfront."],
                ].map(([Icon, title, body]) => (
                  <div key={title} className="feature-card">
                    <div className="feature-icon"><Icon size={24} /></div>
                    <h3>{title}</h3>
                    <p>{body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {view === "group" && (
            <div className="stack">
              <Panel title="Groups" subtitle="Create a household/group and add members.">
                <div className="form-row">
                  <input value={newGroup} onChange={(e) => setNewGroup(e.target.value)} placeholder="New group name, e.g. Apartment 204" />
                  <button className="primary-button" onClick={createGroup}>Create Group</button>
                </div>

                <div className="card-grid">
                  {state.groups.map((group) => (
                    <button
                      key={group.id}
                      onClick={() => setState((prev) => ({ ...prev, activeGroupId: group.id, activeCartId: prev.carts.find((cart) => cart.groupId === group.id)?.id || "" }))}
                      className={group.id === activeGroup?.id ? "select-card selected" : "select-card"}
                    >
                      <strong>{group.name}</strong>
                      <p>{group.members.length} members</p>
                    </button>
                  ))}
                </div>
              </Panel>

              <Panel title={activeGroup?.name || "Group Detail"} subtitle="Members are stored inside this local prototype.">
                <div className="form-row">
                  <input value={newMember} onChange={(e) => setNewMember(e.target.value)} placeholder="Member name" />
                  <button className="dark-button" onClick={addMember}>Add Member</button>
                </div>

                <div className="card-grid">
                  {activeGroup?.members?.map((member) => (
                    <div key={member.id} className="member-card">
                      <span className="avatar large">{member.name.slice(0, 1)}</span>
                      <strong>{member.name}</strong>
                      <p>{member.email}</p>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
          )}

          {view === "cart" && (
            <div className="stack">
              <Panel title="Create Cart" subtitle="Each purchase/session gets its own cart.">
                <div className="form-row three">
                  <input value={newCart} onChange={(e) => setNewCart(e.target.value)} placeholder="Cart name, e.g. DoorDash Night" />
                  <input value={newMerchant} onChange={(e) => setNewMerchant(e.target.value)} placeholder="Merchant/source, optional" />
                  <button className="primary-button" onClick={createCart}>Create Cart</button>
                </div>

                <div className="chip-row">
                  {state.carts.filter((cart) => cart.groupId === activeGroup?.id).map((cart) => (
                    <button
                      key={cart.id}
                      onClick={() => setState((prev) => ({ ...prev, activeCartId: cart.id }))}
                      className={cart.id === activeCart?.id ? "chip active" : "chip"}
                    >
                      {cart.name}
                    </button>
                  ))}
                </div>
              </Panel>

              {!activeCart ? (
                <EmptyState icon={ShoppingCart} title="No cart selected" body="Create a cart first, then add items and split them." />
              ) : (
                <Panel
                  title={activeCart.name}
                  subtitle={`${activeCart.merchant || "Manual cart"} · ${cartItems.length} items · ${currency(cartSubtotal)} total`}
                  right={<StatusPill status={activeCart.status} />}
                >
                  <div className="item-form">
                    <input value={itemDraft.name} onChange={(e) => setItemDraft((prev) => ({ ...prev, name: e.target.value }))} placeholder="Item name" />
                    <input value={itemDraft.price} onChange={(e) => setItemDraft((prev) => ({ ...prev, price: e.target.value }))} placeholder="Price" type="number" step="0.01" />
                    <input value={itemDraft.qty} onChange={(e) => setItemDraft((prev) => ({ ...prev, qty: e.target.value }))} placeholder="Qty" type="number" min="1" />
                    <select value={itemDraft.splitType} onChange={(e) => setItemDraft((prev) => ({ ...prev, splitType: e.target.value, participants: [], assignedUserId: "" }))}>
                      <option>Equal</option>
                      <option>Personal</option>
                      <option>Subgroup</option>
                      <option>Custom</option>
                    </select>
                    <button className="primary-button" onClick={addItem}><Plus size={18} /> Add</button>

                    {itemDraft.splitType === "Personal" && (
                      <select value={itemDraft.assignedUserId} onChange={(e) => setItemDraft((prev) => ({ ...prev, assignedUserId: e.target.value }))}>
                        <option value="">Assign to...</option>
                        {activeGroup.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
                      </select>
                    )}

                    {(itemDraft.splitType === "Subgroup" || itemDraft.splitType === "Custom") && (
                      <div className="participant-box">
                        <strong>{itemDraft.splitType === "Custom" ? "Custom manual amounts come in V1.1. For now, selected people split evenly." : "Choose subgroup participants"}</strong>
                        <div className="chip-row">
                          {activeGroup.members.map((member) => {
                            const selected = itemDraft.participants.includes(member.id);
                            return (
                              <button
                                key={member.id}
                                onClick={() =>
                                  setItemDraft((prev) => ({
                                    ...prev,
                                    participants: selected ? prev.participants.filter((id) => id !== member.id) : [...prev.participants, member.id],
                                  }))
                                }
                                className={selected ? "chip active" : "chip"}
                              >
                                {member.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="stack top-space">
                    {cartItems.length === 0 ? (
                      <EmptyState icon={ClipboardList} title="No items yet" body="Add the first item. Tax, tip, shipping, and fees should be added as separate line items in V1." />
                    ) : (
                      cartItems.map((item) => (
                        <div key={item.id} className="item-card">
                          <div>
                            <div className="item-title">
                              <h3>{item.name}</h3>
                              <span>{item.splitType}</span>
                            </div>
                            <p>{currency(item.price)} × {item.qty} = <strong>{currency(item.price * item.qty)}</strong></p>
                            <p>{item.splitType === "Personal" ? `Assigned to ${memberName(item.assignedUserId)}` : `Participants: ${(item.participants || activeGroup.members.map((m) => m.id)).map(memberName).join(", ")}`}</p>
                          </div>
                          <button className="danger-button" onClick={() => removeItem(item.id)}><Trash2 size={16} /> Remove</button>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="cart-actions">
                    <div className="total-box">
                      <small>Cart total</small>
                      <strong>{currency(cartSubtotal)}</strong>
                    </div>
                    <button className="dark-button" onClick={sendForApproval}>Send for Approval</button>
                    <button className="secondary-button" onClick={exportSummary}>Copy Summary</button>
                  </div>
                </Panel>
              )}
            </div>
          )}

          {view === "approve" && (
            <div className="stack">
              <Panel title="Approval Flow" subtitle="Switch users in the top-right to simulate each roommate approving or denying.">
                <div className="notice">
                  <small>Currently acting as</small>
                  <select value={state.currentUserId} onChange={(e) => setState((prev) => ({ ...prev, currentUserId: e.target.value }))}>
                    {activeGroup?.members?.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
                  </select>
                </div>

                {!cartApprovals.length && (
                  <EmptyState icon={Check} title="No approval request yet" body="Open the cart and click Send for Approval to create pending approvals." />
                )}

                {cartApprovals.length > 0 && currentUser && (
                  <div className="approval-grid">
                    <div className="mini-panel">
                      <div className="approval-head">
                        <div>
                          <small>Your estimated share</small>
                          <strong>{currency(shares[currentUser.id]?.total || 0)}</strong>
                        </div>
                        <StatusPill status={cartApprovals.find((a) => a.userId === currentUser.id)?.status || "Pending"} />
                      </div>

                      <div className="stack">
                        {(shares[currentUser.id]?.lines || []).map(({ item, amount }) => (
                          <div key={item.id} className="total-row">
                            <div>
                              <strong>{item.name}</strong>
                              <small>{item.splitType}</small>
                            </div>
                            <b>{currency(amount)}</b>
                          </div>
                        ))}
                      </div>

                      <textarea value={approvalNote} onChange={(e) => setApprovalNote(e.target.value)} placeholder="Optional note: too expensive, not mine, change split, etc." />

                      <div className="button-grid">
                        <button className="primary-button" onClick={() => submitApproval("Approved")}><Check size={18} /> Approve</button>
                        <button className="warn-button" onClick={() => submitApproval("Suggest Edit")}>Suggest Edit</button>
                        <button className="danger-button" onClick={() => submitApproval("Denied")}><X size={18} /> Deny</button>
                      </div>
                    </div>

                    <ApprovalList approvals={cartApprovals} members={activeGroup.members} />
                  </div>
                )}
              </Panel>
            </div>
          )}

          {view === "summary" && (
            <div className="stack">
              <Panel
                title="Final Summary"
                subtitle="This is the money clarity screen. It shows exactly who owes what."
                right={<StatusPill status={activeCart?.status || "Draft"} />}
              >
                <div className="stat-grid">
                  <div className="stat"><small>Cart total</small><strong>{currency(cartSubtotal)}</strong></div>
                  <div className="stat"><small>Approvals</small><strong>{approvedCount}/{cartApprovals.length || activeGroup?.members?.length || 0}</strong></div>
                  <div className="stat"><small>Needs attention</small><strong>{deniedCount}</strong></div>
                </div>

                <div className="stack top-space">
                  {activeGroup?.members?.map((member) => {
                    const approval = cartApprovals.find((a) => a.userId === member.id);
                    return (
                      <div key={member.id} className="summary-row">
                        <div className="summary-left">
                          <span className="avatar large">{member.name.slice(0, 1)}</span>
                          <div>
                            <strong>{member.name}</strong>
                            <small>{approval?.note || "No note"}</small>
                          </div>
                        </div>
                        <div className="summary-right">
                          <StatusPill status={approval?.status || "Pending"} />
                          <b>{currency(shares[member.id]?.total || 0)}</b>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="button-row top-space">
                  <button
                    className="primary-button"
                    onClick={markPaid}
                    disabled={!allApproved && activeCart?.status !== "Approved"}
                  >
                    Mark Cart Paid / Complete
                  </button>
                  <button className="secondary-button" onClick={exportSummary}>Copy Summary</button>
                </div>
              </Panel>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
