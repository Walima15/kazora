// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

/// @title KazoraEscrow - USDC escrow for local micro-gigs
/// @notice A poster locks USDC for a gig. Only the poster can release it to the
///         solver who delivered, or refund it to themselves after the deadline.
///         No admin keys, no upgradability, no custody by Kazora.
contract KazoraEscrow {
    enum Status { None, Funded, Released, Refunded }

    struct Escrow {
        address poster;
        address solver;
        uint128 amount;
        uint64 deadline;
        Status status;
    }

    IERC20 public immutable usdc;
    mapping(bytes32 => Escrow) public escrows;
    uint256 private locked = 1;

    event Funded(bytes32 indexed gigId, address indexed poster, uint256 amount, uint64 deadline);
    event Released(bytes32 indexed gigId, address indexed solver, uint256 amount);
    event Refunded(bytes32 indexed gigId, address indexed poster, uint256 amount);

    error AlreadyExists();
    error InvalidAmount();
    error InvalidDeadline();
    error NotPoster();
    error NotFunded();
    error InvalidSolver();
    error DeadlineNotReached();
    error TransferFailed();
    error Reentrancy();

    modifier nonReentrant() {
        if (locked != 1) revert Reentrancy();
        locked = 2;
        _;
        locked = 1;
    }

    constructor(IERC20 _usdc) {
        usdc = _usdc;
    }

    /// @notice Lock amount USDC (6 decimals) for gigId. Requires prior approve().
    function fund(bytes32 gigId, uint128 amount, uint64 deadline) external nonReentrant {
        if (escrows[gigId].status != Status.None) revert AlreadyExists();
        if (amount == 0) revert InvalidAmount();
        if (deadline <= block.timestamp) revert InvalidDeadline();
        escrows[gigId] = Escrow(msg.sender, address(0), amount, deadline, Status.Funded);
        if (!usdc.transferFrom(msg.sender, address(this), amount)) revert TransferFailed();
        emit Funded(gigId, msg.sender, amount, deadline);
    }

    /// @notice Poster approves the delivered proof and pays the solver.
    function release(bytes32 gigId, address solver) external nonReentrant {
        Escrow storage e = escrows[gigId];
        if (e.status != Status.Funded) revert NotFunded();
        if (msg.sender != e.poster) revert NotPoster();
        if (solver == address(0) || solver == e.poster) revert InvalidSolver();
        e.status = Status.Released;
        e.solver = solver;
        if (!usdc.transfer(solver, e.amount)) revert TransferFailed();
        emit Released(gigId, solver, e.amount);
    }

    /// @notice Poster reclaims funds once the deadline passed without a release.
    function refund(bytes32 gigId) external nonReentrant {
        Escrow storage e = escrows[gigId];
        if (e.status != Status.Funded) revert NotFunded();
        if (msg.sender != e.poster) revert NotPoster();
        if (block.timestamp < e.deadline) revert DeadlineNotReached();
        e.status = Status.Refunded;
        if (!usdc.transfer(e.poster, e.amount)) revert TransferFailed();
        emit Refunded(gigId, e.poster, e.amount);
    }
}
