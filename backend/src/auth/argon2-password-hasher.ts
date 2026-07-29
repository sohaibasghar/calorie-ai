import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';

import { PasswordHasherPort } from './ports/password-hasher.port';

/**
 * argon2id, per PRD §7.
 *
 * **The parameters below are a security decision, not a default to tune for
 * speed.** argon2id resists both GPU brute force and side-channel attack; its
 * cost is what makes an offline attack on a stolen database expensive. Raising
 * them later is safe — hashes are self-describing, so `verify` still accepts
 * older ones and they can be re-hashed on next successful sign-in. Lowering them
 * silently weakens every password in the system.
 */
@Injectable()
export class Argon2PasswordHasher extends PasswordHasherPort {
  private readonly options: argon2.HashOptions = {
    type: argon2.argon2id,
    // 64 MiB. The dominant cost, and what makes parallel cracking expensive.
    memoryCost: 65_536,
    timeCost: 3,
    parallelism: 4,
  };

  async hash(plaintext: string): Promise<string> {
    return argon2.hash(plaintext, this.options);
  }

  async verify(hash: string, plaintext: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, plaintext);
    } catch {
      // A malformed or truncated hash must read as "wrong password", not as a
      // 500. Throwing here would let an attacker distinguish a corrupt record
      // from an incorrect password.
      return false;
    }
  }
}
