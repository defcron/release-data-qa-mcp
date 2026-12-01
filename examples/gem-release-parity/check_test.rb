require "minitest/autorun"
require_relative "check"

class GemReleaseParityTest < Minitest::Test
  URL = "https://gem.coop/gems/example-1.2.3-arm64-darwin.gem"
  PACKAGE_BYTES = "synthetic gem bytes\x00\xff".b.freeze
  GOOD_HASH = Digest::SHA256.hexdigest(PACKAGE_BYTES)

  FakeResponse = Struct.new(:code, :headers, :chunks) do
    def [](name)
      headers[name]
    end

    def read_body
      chunks.each { |chunk| yield chunk }
    end
  end

  def check(status: 200, chunks: [PACKAGE_BYTES], headers: {}, expected: GOOD_HASH)
    response = FakeResponse.new(status.to_s, headers, chunks)
    http = Object.new
    http.define_singleton_method(:request) do |request, &receive|
      raise "Unexpected HTTP request" unless request["accept-encoding"] == "identity"

      receive.call(response)
    end
    Net::HTTP.stub(:start, ->(*, &open) { open.call(http) }) do
      check_package(URL, expected)
    end
  end

  def test_matches_bytes_read_in_multiple_chunks
    result = check(chunks: [PACKAGE_BYTES.byteslice(0, 4), PACKAGE_BYTES.byteslice(4..-1)],
                   headers: { "content-length" => PACKAGE_BYTES.bytesize.to_s })
    assert_equal "matched", result[:status]
    assert_equal GOOD_HASH, result[:sha256]
    assert_equal PACKAGE_BYTES.bytesize, result[:bytes]
  end

  def test_detects_changed_bytes
    result = check(chunks: ["different bytes"])
    assert_equal "mismatch", result[:status]
    assert_equal Digest::SHA256.hexdigest("different bytes"), result[:sha256]
  end

  def test_distinguishes_a_missing_package
    assert_equal({ url: URL, status: "missing", http_status: 404 }, check(status: 404))
  end

  def test_rejects_a_truncated_response_even_if_its_bytes_match_the_pin
    result = check(headers: { "content-length" => (PACKAGE_BYTES.bytesize + 1).to_s })
    assert_equal "retrieval-error", result[:status]
    assert_equal "Empty or incomplete package", result[:error]
  end

  def test_rejects_an_oversize_declared_body
    result = check(headers: { "content-length" => (MAX_BYTES + 1).to_s })
    assert_equal "retrieval-error", result[:status]
    assert_equal "Package size is outside the allowed range", result[:error]
  end

  def test_rejects_a_redirect
    assert_equal({ url: URL, status: "retrieval-error", http_status: 302 }, check(status: 302))
  end
end
