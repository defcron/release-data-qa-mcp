# Gem Release Parity

Compare one exact Ruby package from RubyGems.org and gem.coop with a SHA-256 recorded from the maintainer's approved build. The checker uses HTTPS and streams each response into a hash. It does not install or run gem code.

```sh
shasum -a 256 pkg/example-1.2.3.gem
ruby check.rb example-1.2.3.gem YOUR_RECORDED_SHA256
```

Include the platform in the filename when applicable, such as `example-1.2.3-arm64-darwin.gem`. The JSON report distinguishes a match, different bytes, HTTP 404, and retrieval errors. Exit code 0 means both registries matched, 1 means a mismatch or missing package, and 2 means an input or retrieval error. The prototype rejects redirects, caps each download at 20 MiB, and uses only the two fixed registry endpoints.

Try it with a public example from the RubyGems lockfile guide.

```sh
ruby check.rb rack-3.2.6.gem 5ed78e1f73b2e25679bec7d45ee2d4483cc4146eb1be0264fc4d94cb5ef212c2
```

[Bundler lockfile checksum documentation](https://guides.rubygems.org/gemfile-lock/)

## Offline checks

Run `ruby check_test.rb` with Minitest installed. The synthetic responses cover a matching package, changed bytes, a missing package, a truncated response, an oversized declared body, and a redirect. The tests require no network access. The public Rack example exercises both actual registries separately.

## GitHub Actions

The [smoke workflow](../../.github/workflows/gem-release-parity.yml) runs the offline tests and uploads a JSON report from the public comparison. To use the check in your own release workflow, record the SHA-256 of your approved build before publishing. Run the comparison after both registries should have the exact file, using that recorded hash. The public workflow pins the hash given in the Bundler guide.
