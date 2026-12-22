export interface PlayerState {
  userId: string;
  turn: number;
  attacksLeft: number;
  // null tant que le joueur n'a jamais fini un tour
  lastTurnEndedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PlayerRepository {
  // Création paresseuse au premier passage du joueur
  getOrCreate(userId: string, attacksPerTurn: number): Promise<PlayerState>;
}
